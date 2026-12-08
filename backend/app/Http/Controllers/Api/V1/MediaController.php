<?php
namespace App\Http\Controllers\Api\V1;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
class MediaController extends Controller {
 public function upload(Request $r) { $d=$r->validate(['file'=>'required|image|max:10240']); $path=$d['file']->store('cms-media','local'); return response()->json(['path'=>$path,'url'=>'/media/'.basename($path)],201); }
 public function index() { $files=collect(Storage::disk('local')->files('cms-media'))->map(fn($p)=>['name'=>basename($p),'path'=>$p,'created_at'=>Storage::disk('local')->lastModified($p)])->sortByDesc('created_at')->take(200)->values(); return response()->json(['data'=>$files]); }
 public function destroy(string $name) { abort_if(str_contains($name,'/')||str_contains($name,'..'),404); Storage::disk('local')->delete('cms-media/'.$name); return response()->json(['ok'=>true]); }
 public function show(string $name) { abort_if(str_contains($name,'/')||str_contains($name,'..'),404); $path='cms-media/'.$name; abort_unless(Storage::disk('local')->exists($path),404); return Storage::disk('local')->response($path, null, ['Cache-Control'=>'public, max-age=86400']); }
}
