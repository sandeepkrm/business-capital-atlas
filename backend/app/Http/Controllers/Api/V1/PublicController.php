<?php
namespace App\Http\Controllers\Api\V1;
use App\Http\Controllers\Controller;
use App\Http\Requests\SubmitEnquiryRequest;
use App\Http\Requests\SubmitPartnerRequest;
use App\Models\{CmsPage,Lender,NavItem,SeoOverride,SiteSetting,Enquiry,PartnerApplication};
use Illuminate\Http\Request;
class PublicController extends Controller {
 public function site() { return response()->json(['nav'=>NavItem::where(fn($q)=>$q->where('visible',true)->orWhere('visible_in_footer',true))->orderBy('sort_order')->get(['id','menu','section','label','href','sort_order','visible','visible_in_footer']),'seo'=>SeoOverride::all(['path','title','description','og_image_url','noindex']),'settings'=>SiteSetting::find(1)]); }
 public function page(string $kind,string $slug) { abort_unless(in_array($kind,['page','post'],true),404); $row=CmsPage::where(['kind'=>$kind,'slug'=>$slug,'published'=>true])->first(); return response()->json(['data'=>$row]); }
 public function posts() { return response()->json(['data'=>CmsPage::where(['kind'=>'post','published'=>true])->orderByDesc('published_at')->get(['slug','title','excerpt','category','hero_image_url','published_at','author'])]); }
 public function slugs() { return response()->json(['data'=>CmsPage::where('published',true)->get(['kind','slug'])]); }
 public function lenders(Request $request) { $query=Lender::where('visible',true); if($request->filled('product')) $query->whereJsonContains('products',$request->string('product')->toString()); return response()->json(['data'=>$query->orderByDesc('featured')->orderBy('sort_order')->get(['id','name','logo_url','description','products','rate_from','min_amount','max_amount','term','speed','apply_url','featured','source_url','checked_at','relationship'])]); }
 public function enquiry(SubmitEnquiryRequest $request) { $data=$request->safe()->except('website_hp'); $row=Enquiry::create($data); return response()->json(['reference'=>strtoupper(substr(str_replace('-','',$row->id),0,8))],201); }
 public function partner(SubmitPartnerRequest $request) { $data=$request->safe()->except('website_hp'); $row=PartnerApplication::create($data); return response()->json(['reference'=>strtoupper(substr(str_replace('-','',$row->id),0,8))],201); }
}
