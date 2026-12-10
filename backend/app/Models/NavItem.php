<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
class NavItem extends Model { use HasUuids; public $timestamps=false; protected $guarded=['id']; protected function casts(): array { return ['visible'=>'boolean','visible_in_footer'=>'boolean','sort_order'=>'integer']; } }
