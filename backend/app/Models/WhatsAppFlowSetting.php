<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class WhatsAppFlowSetting extends Model { protected $table='whatsapp_flow_settings'; public $incrementing=false; public $timestamps=false; protected $guarded=[]; protected function casts(): array { return ['ai_enabled'=>'boolean','knowledge_kinds'=>'array']; } }
