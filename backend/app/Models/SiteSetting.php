<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class SiteSetting extends Model { protected $table='site_settings'; protected $primaryKey='id'; public $incrementing=false; public $timestamps=false; protected $keyType='int'; protected $guarded=[]; protected function casts(): array { return ['social'=>'array']; } }
