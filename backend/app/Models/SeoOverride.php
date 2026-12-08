<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class SeoOverride extends Model { protected $primaryKey='path'; public $incrementing=false; protected $keyType='string'; const CREATED_AT=null; protected $guarded=[]; protected function casts(): array { return ['noindex'=>'boolean','updated_at'=>'datetime']; } }
