<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
class ChatMessage extends Model { use HasUuids; const UPDATED_AT=null; protected $guarded=['id']; protected function casts(): array { return ['created_at'=>'datetime']; } }
