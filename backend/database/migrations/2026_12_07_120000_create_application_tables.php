<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('user_roles', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->enum('role', ['admin', 'editor']);
            $table->unique(['user_id', 'role']);
        });
        Schema::create('enquiries', function (Blueprint $table) {
            $table->uuid('id')->primary(); $table->timestamp('created_at')->useCurrent();
            $table->text('full_name'); $table->text('email'); $table->text('phone')->nullable(); $table->text('company')->nullable();
            $table->text('funding_purpose')->nullable(); $table->text('amount')->nullable(); $table->text('business_type')->nullable();
            $table->text('time_trading')->nullable(); $table->text('turnover')->nullable(); $table->text('message')->nullable(); $table->text('source_page')->nullable();
            $table->boolean('consent')->default(false); $table->string('status', 100)->default('new');
        });
        Schema::create('partner_applications', function (Blueprint $table) {
            $table->uuid('id')->primary(); $table->timestamp('created_at')->useCurrent();
            $table->text('full_name'); $table->text('email'); $table->text('phone')->nullable(); $table->text('company'); $table->text('website')->nullable();
            $table->text('partner_type')->nullable(); $table->text('fca_number')->nullable(); $table->text('message')->nullable();
            $table->boolean('consent')->default(false); $table->string('status', 100)->default('new');
        });
        Schema::create('cms_pages', function (Blueprint $table) {
            $table->uuid('id')->primary(); $table->timestamp('created_at')->useCurrent(); $table->timestamp('updated_at')->useCurrent();
            $table->string('kind', 100)->default('page'); $table->string('slug', 200); $table->text('title'); $table->text('seo_title')->nullable(); $table->text('seo_description')->nullable();
            $table->text('eyebrow')->nullable(); $table->text('excerpt')->nullable(); $table->longText('body')->default(DB::raw("('')")); $table->text('hero_image_url')->nullable();
            $table->text('category')->nullable(); $table->text('author')->nullable(); $table->boolean('published')->default(false); $table->timestamp('published_at')->nullable();
            $table->unique(['kind', 'slug']); $table->index(['kind', 'published', 'published_at']);
        });
        Schema::create('nav_items', function (Blueprint $table) {
            $table->uuid('id')->primary(); $table->text('menu'); $table->text('section')->nullable(); $table->text('label'); $table->text('href');
            $table->integer('sort_order')->default(0); $table->boolean('visible')->default(true); $table->index(['visible', 'sort_order']);
        });
        Schema::create('seo_overrides', function (Blueprint $table) {
            $table->string('path', 255)->primary(); $table->text('title')->nullable(); $table->text('description')->nullable(); $table->text('og_image_url')->nullable();
            $table->boolean('noindex')->default(false); $table->timestamp('updated_at')->useCurrent();
        });
        Schema::create('lenders', function (Blueprint $table) {
            $table->uuid('id')->primary(); $table->text('name'); $table->text('logo_url')->nullable(); $table->text('description')->nullable();
            $table->json('products')->default(DB::raw("('[]')")); $table->text('rate_from')->nullable(); $table->text('min_amount')->nullable(); $table->text('max_amount')->nullable();
            $table->text('term')->nullable(); $table->text('speed')->nullable(); $table->text('apply_url')->nullable(); $table->boolean('featured')->default(false);
            $table->boolean('visible')->default(true); $table->integer('sort_order')->default(0); $table->text('source_url')->nullable(); $table->date('checked_at')->nullable();
            $table->string('relationship', 100)->default('unconfirmed'); $table->timestamps(); $table->index(['visible', 'featured', 'sort_order']);
        });
        Schema::create('site_settings', function (Blueprint $table) {
            $table->unsignedInteger('id')->primary();
            foreach (['company_name','trading_name','company_number','registered_address','fca_status','fca_number','principal_firm','phone','email'] as $column) $table->text($column)->nullable();
            $table->json('social')->default(DB::raw("('{}')")); $table->text('company_history')->nullable(); $table->text('company_services')->nullable(); $table->timestamp('updated_at')->useCurrent();
        });
        Schema::create('chatbot_knowledge', function (Blueprint $table) {
            $table->uuid('id')->primary(); $table->string('kind', 100)->default('faq'); $table->text('title'); $table->longText('content')->default(DB::raw("('')"));
            $table->boolean('active')->default(true); $table->timestamps();
        });
        Schema::create('chat_conversations', function (Blueprint $table) {
            $table->uuid('id')->primary(); $table->text('visitor_token'); $table->text('visitor_name')->nullable(); $table->text('visitor_email')->nullable();
            $table->string('status', 100)->default('open'); $table->text('page')->nullable(); $table->timestamp('created_at')->useCurrent(); $table->timestamp('last_message_at')->useCurrent();
            $table->index('last_message_at');
        });
        Schema::create('chat_messages', function (Blueprint $table) {
            $table->uuid('id')->primary(); $table->foreignUuid('conversation_id')->constrained('chat_conversations')->cascadeOnDelete();
            $table->text('role'); $table->longText('content'); $table->timestamp('created_at')->useCurrent(); $table->index(['conversation_id', 'created_at']);
        });
        Schema::create('whatsapp_flow_settings', function (Blueprint $table) {
            $table->unsignedInteger('id')->primary(); $table->boolean('ai_enabled')->default(true); $table->json('knowledge_kinds')->default(DB::raw("('[\"faq\",\"guide\",\"settings\"]')"));
            $table->string('handover_message', 100)->default('Continue on WhatsApp with our team'); $table->string('team_message', 1000)->default('Thank you. Our team will follow up on your enquiry.'); $table->timestamp('updated_at')->useCurrent();
        });
        if (DB::connection()->getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE site_settings ADD CONSTRAINT site_settings_id_check CHECK (id = 1)');
            DB::statement('ALTER TABLE whatsapp_flow_settings ADD CONSTRAINT whatsapp_flow_settings_id_check CHECK (id = 1)');
        }
    }

    public function down(): void
    {
        foreach (['whatsapp_flow_settings','chat_messages','chat_conversations','chatbot_knowledge','site_settings','lenders','seo_overrides','nav_items','cms_pages','partner_applications','enquiries','user_roles'] as $table) Schema::dropIfExists($table);
    }
};
