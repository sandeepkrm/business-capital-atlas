<?php
namespace App\Http\Requests;
use Illuminate\Foundation\Http\FormRequest;
class SubmitPartnerRequest extends FormRequest {
 public function authorize(): bool { return true; }
 public function rules(): array { return ['full_name'=>'required|string|min:2|max:120','email'=>'required|email|max:200','phone'=>'nullable|string|max:40','company'=>'required|string|min:2|max:160','website'=>'nullable|string|max:200','partner_type'=>'nullable|string|max:80','fca_number'=>'nullable|string|max:40','message'=>'nullable|string|max:2000','consent'=>'accepted','website_hp'=>'nullable|prohibited']; }
}
