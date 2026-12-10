<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class AdminController extends Controller
{
    private array $tables = ['enquiries' => 'enquiries', 'partner-applications' => 'partner_applications', 'pages' => 'cms_pages', 'navigation' => 'nav_items', 'seo' => 'seo_overrides', 'lenders' => 'lenders', 'company' => 'site_settings', 'knowledge' => 'chatbot_knowledge', 'whatsapp-flow' => 'whatsapp_flow_settings'];
    private array $models = ['enquiries' => \App\Models\Enquiry::class, 'partner-applications' => \App\Models\PartnerApplication::class, 'pages' => \App\Models\CmsPage::class, 'navigation' => \App\Models\NavItem::class, 'seo' => \App\Models\SeoOverride::class, 'lenders' => \App\Models\Lender::class, 'company' => \App\Models\SiteSetting::class, 'knowledge' => \App\Models\ChatbotKnowledge::class, 'whatsapp-flow' => \App\Models\WhatsAppFlowSetting::class];
    private function table(string $resource): string
    {
        abort_unless(isset($this->tables[$resource]), 404);
        return $this->tables[$resource];
    }
    public function index(Request $request, string $resource)
    {
        $table = $this->table($resource);
        Gate::authorize('viewAny', $this->models[$resource]);
        $query = DB::table($table);
        if ($resource === 'pages') {
            if ($request->filled('kind')) $query->where('kind', $request->string('kind'));
            $query->orderByDesc('updated_at');
        } elseif (in_array($resource, ['enquiries', 'partner-applications'])) $query->orderByDesc('created_at');
        elseif ($resource === 'knowledge') $query->orderBy('created_at');
        elseif (in_array($resource, ['navigation', 'lenders'])) $query->orderBy('sort_order');
        if (in_array($resource, ['company', 'whatsapp-flow'])) return response()->json(['data' => $this->decodeJson($resource, $query->find(1))]);
        return response()->json(['data' => $query->limit(500)->get()->map(fn($row) => $this->decodeJson($resource, $row))]);
    }
    public function store(Request $request, string $resource)
    {
        abort_unless(!in_array($resource, ['enquiries', 'partner-applications']), 405);
        $table = $this->table($resource);
        Gate::authorize('create', $this->models[$resource]);
        $data = $this->encodeJson($this->validateResource($request, $resource));
        if (in_array($resource, ['company', 'whatsapp-flow'])) {
            $data['id'] = 1;
            $data['updated_at'] = now();
            DB::table($table)->updateOrInsert(['id' => 1], $data);
            return response()->json(['data' => $this->decodeJson($resource, DB::table($table)->find(1))]);
        }
        if ($resource === 'seo') {
            DB::table($table)->insert($data + ['updated_at' => now()]);
            return response()->json(['data' => $this->decodeJson($resource, DB::table($table)->where('path', $data['path'])->first())], 201);
        }
        $id = (string)\Illuminate\Support\Str::uuid();
        $data['id'] = $id;
        if (in_array($resource, ['pages', 'lenders', 'knowledge'])) {
            $data['created_at'] = now();
            $data['updated_at'] = now();
        }
        DB::table($table)->insert($data);
        return response()->json(['data' => $this->decodeJson($resource, DB::table($table)->where('id', $id)->first())], 201);
    }
    public function update(Request $request, string $resource, string $id)
    {
        $table = $this->table($resource);
        $key = $resource === 'seo' ? 'path' : 'id';
        $query = DB::table($table)->where($key, $id);
        abort_unless($query->exists(), 404);
        Gate::authorize('update', $this->models[$resource]::where($key, $id)->firstOrFail());
        $data = $this->encodeJson($this->validateResource($request, $resource, true));
        if (in_array($resource, ['pages', 'lenders', 'knowledge', 'seo', 'company', 'whatsapp-flow'])) $data['updated_at'] = now();
        $query->update($data);
        return response()->json(['data' => $this->decodeJson($resource, DB::table($table)->where($key, $id)->first())]);
    }
    public function destroy(string $resource, string $id, Request $request)
    {
        $table = $this->table($resource);
        $key = $resource === 'seo' ? 'path' : 'id';
        $model = $this->models[$resource]::where($key, $id)->firstOrFail();
        Gate::authorize('delete', $model);
        DB::table($table)->where($key, $id)->delete();
        return response()->json(['ok' => true]);
    }
    public function upsertSeo(Request $request)
    {
        $data = $this->encodeJson($this->validateResource($request, 'seo'));
        $data['updated_at'] = now();
        DB::table('seo_overrides')->updateOrInsert(['path' => $data['path']], $data);
        return response()->json(['data' => DB::table('seo_overrides')->where('path', $data['path'])->first()]);
    }
    public function deleteSeo(Request $request)
    {
        $data = $request->validate(['path' => 'required|string|max:255']);
        abort_unless(DB::table('seo_overrides')->where('path', $data['path'])->delete(), 404);
        return response()->json(['ok' => true]);
    }
    private function validateResource(Request $r, string $resource, bool $partial = false): array
    {
        $rules = match ($resource) {
            'enquiries', 'partner-applications' => ['status' => 'required|string|max:100'],
            'pages' => [
                'kind' => ($partial ? 'sometimes|' : '') . 'required|in:page,post',
                'slug' => ($partial ? 'sometimes|' : '') . 'required|string|max:200',
                'title' => ($partial ? 'sometimes|' : '') . 'required|string',
                'seo_title' => 'nullable|string', 'seo_description' => 'nullable|string',
                'eyebrow' => 'nullable|string', 'excerpt' => 'nullable|string',
                'body' => ($partial ? 'sometimes|' : '') . 'required|string',
                'hero_image_url' => 'nullable|string', 'category' => 'nullable|string', 'author' => 'nullable|string',
                'published' => 'boolean', 'published_at' => 'nullable|date',
                'hero' => 'nullable|array',
                'hero.primary_label' => 'nullable|string|max:120', 'hero.primary_url' => 'nullable|string|max:1000',
                'hero.secondary_label' => 'nullable|string|max:120', 'hero.secondary_url' => 'nullable|string|max:1000',
                'hero.highlights' => 'nullable|array|max:8', 'hero.highlights.*' => 'nullable|string|max:120',
                'cta' => 'nullable|array',
                'cta.eyebrow' => 'nullable|string|max:120', 'cta.heading' => 'nullable|string|max:300',
                'cta.description' => 'nullable|string|max:1000', 'cta.button_label' => 'nullable|string|max:120',
                'cta.button_url' => 'nullable|string|max:1000',
                'faqs' => 'nullable|array|max:50',
                'faqs.*.question' => 'nullable|string|max:500', 'faqs.*.answer' => 'nullable|string|max:5000',
                'sections' => 'nullable|array|max:24',
                'sections.*.eyebrow' => 'nullable|string|max:120', 'sections.*.heading' => 'nullable|string|max:300',
                'sections.*.content' => 'nullable|string|max:20000', 'sections.*.image_url' => 'nullable|string|max:1000',
                'sections.*.background_color' => ['nullable', 'string', 'regex:/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/'],
                'sections.*.image_position' => 'nullable|in:left,right',
                'sections.*.cta_label' => 'nullable|string|max:120', 'sections.*.cta_url' => 'nullable|string|max:1000',
            ],
            'navigation' => ['menu' => ($partial ? 'sometimes|' : '') . 'required|string', 'section' => 'nullable|string', 'label' => ($partial ? 'sometimes|' : '') . 'required|string', 'href' => ($partial ? 'sometimes|' : '') . 'required|string', 'sort_order' => 'integer', 'visible' => 'boolean', 'visible_in_footer' => 'boolean'],
            'seo' => ['path' => ($partial ? 'sometimes|' : '') . 'required|string|max:255', 'title' => 'nullable|string', 'description' => 'nullable|string', 'og_image_url' => 'nullable|string', 'noindex' => 'boolean'],
            'lenders' => ['name' => ($partial ? 'sometimes|' : '') . 'required|string', 'logo_url' => 'nullable|string', 'description' => 'nullable|string', 'products' => 'required|array', 'rate_from' => 'nullable|string', 'min_amount' => 'nullable|string', 'max_amount' => 'nullable|string', 'term' => 'nullable|string', 'speed' => 'nullable|string', 'apply_url' => 'nullable|string', 'featured' => 'boolean', 'visible' => 'boolean', 'sort_order' => 'integer', 'source_url' => 'nullable|string', 'checked_at' => 'nullable|date', 'relationship' => 'required|in:unconfirmed,public_listing,partner'],
            'company' => ['id' => 'integer|in:1', 'company_name' => 'nullable|string', 'trading_name' => 'nullable|string', 'company_number' => 'nullable|string', 'registered_address' => 'nullable|string', 'fca_status' => 'nullable|string', 'fca_number' => 'nullable|string', 'principal_firm' => 'nullable|string', 'phone' => 'nullable|string', 'email' => 'nullable|string', 'social' => 'required|array', 'company_history' => 'nullable|string', 'company_services' => 'nullable|string'],
            'knowledge' => ['kind' => ($partial ? 'sometimes|' : '') . 'required|string', 'title' => ($partial ? 'sometimes|' : '') . 'required|string', 'content' => ($partial ? 'sometimes|' : '') . 'required|string', 'active' => 'boolean'],
            'whatsapp-flow' => ['id' => 'integer|in:1', 'ai_enabled' => 'boolean', 'knowledge_kinds' => 'required|array', 'handover_message' => 'required|string|max:100', 'team_message' => 'required|string|max:1000'],
            default => abort(404)
        };
        return $r->validate($rules);
    }
    private function encodeJson(array $data): array
    {
        foreach (['products', 'social', 'knowledge_kinds', 'hero', 'cta', 'faqs', 'sections'] as $key) if (isset($data[$key]) && is_array($data[$key])) $data[$key] = json_encode($data[$key], JSON_THROW_ON_ERROR);
        return $data;
    }
    private function decodeJson(string $resource, mixed $row): mixed
    {
        if (!$row) return null;
        $fields = match ($resource) {
            'lenders' => ['products'],
            'company' => ['social'],
            'whatsapp-flow' => ['knowledge_kinds'],
            'pages' => ['hero', 'cta', 'faqs', 'sections'],
            default => []
        };
        foreach ($fields as $field) if (is_string($row->{$field} ?? null)) $row->{$field} = json_decode($row->{$field}, true) ?? [];
        return $row;
    }
}
