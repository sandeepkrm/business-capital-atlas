<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
class ChatConversation extends Model { use HasUuids; const UPDATED_AT=null; protected $guarded=['id']; protected function casts(): array { return ['created_at'=>'datetime','last_message_at'=>'datetime']; } public function messages() { return $this->hasMany(ChatMessage::class,'conversation_id'); } }
