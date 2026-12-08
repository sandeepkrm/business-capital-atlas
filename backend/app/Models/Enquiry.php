<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
class Enquiry extends Model { use HasUuids; public $timestamps = false; protected $guarded = ['id','created_at']; protected function casts(): array { return ['consent'=>'boolean','created_at'=>'datetime']; } }
