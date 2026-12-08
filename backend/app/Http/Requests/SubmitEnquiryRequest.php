<?php
namespace App\Http\Requests;
use Illuminate\Foundation\Http\FormRequest;
class SubmitEnquiryRequest extends FormRequest {
 public function authorize(): bool { return true; }
 public function rules(): array { return ['full_name'=>'required|string|min:2|max:120','email'=>'required|email|max:200','phone'=>'nullable|string|max:40','company'=>'nullable|string|max:160','funding_purpose'=>'nullable|string|max:160','amount'=>'nullable|string|max:40','business_type'=>'nullable|string|max:60','time_trading'=>'nullable|string|max:60','turnover'=>'nullable|string|max:40','message'=>'nullable|string|max:2000','source_page'=>'nullable|string|max:200','consent'=>'accepted','website_hp'=>'nullable|prohibited']; }
}
