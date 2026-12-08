<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
class Lender extends Model { use HasUuids; protected $guarded=['id']; protected function casts(): array { return ['products'=>'array','featured'=>'boolean','visible'=>'boolean','checked_at'=>'date']; } }
