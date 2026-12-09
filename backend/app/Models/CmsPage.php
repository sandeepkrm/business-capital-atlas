<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
class CmsPage extends Model { use HasUuids; protected $guarded=['id']; protected function casts(): array { return ['published'=>'boolean','published_at'=>'datetime','hero'=>'array','cta'=>'array','faqs'=>'array','sections'=>'array']; } }
