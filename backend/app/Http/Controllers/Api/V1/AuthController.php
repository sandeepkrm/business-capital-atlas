<?php
namespace App\Http\Controllers\Api\V1;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
class AuthController extends Controller {
 public function login(Request $request) { $data=$request->validate(['email'=>'required|email','password'=>'required|string']); if(!Auth::attempt($data, true)) throw ValidationException::withMessages(['email'=>['The supplied credentials are incorrect.']]); $request->session()->regenerate(); return response()->json(['user'=>$request->user()->load('roles')]); }
 public function register(Request $request) { $data=$request->validate(['email'=>'required|email|max:255|unique:users,email','password'=>'required|string|min:8']); $user=User::create(['name'=>$data['email'],'email'=>$data['email'],'password'=>Hash::make($data['password'])]); Auth::login($user); $request->session()->regenerate(); return response()->json(['user'=>$user->load('roles')],201); }
 public function me(Request $request) { return response()->json(['user'=>$request->user()->load('roles')]); }
 public function logout(Request $request) { Auth::guard('web')->logout(); $request->session()->invalidate(); $request->session()->regenerateToken(); return response()->json(['ok'=>true]); }
}
