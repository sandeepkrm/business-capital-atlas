<?php
namespace App\Http\Controllers\Api\V1;
use App\Http\Controllers\Controller;
use App\Services\AdvisorService;
use Illuminate\Http\Request;
class AdvisorController extends Controller {
 public function __invoke(Request $request,AdvisorService $advisor) { $data=$request->validate(['needs'=>'required|string|min:10|max:2000','amount'=>'nullable|string|max:60','situation'=>'nullable|string|max:2000']); try { return response()->json($advisor->recommend($data)); } catch(\Throwable $e) { $status=in_array((int)$e->getCode(),[402,429],true)?(int)$e->getCode():500; report($e); return response()->json(['error'=>$e->getMessage()?:'Sorry, we could not generate suggestions right now. Please try again.'],$status); } }
}
