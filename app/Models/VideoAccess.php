<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class VideoAccess extends Model
{
    protected $fillable = ['access_request_id', 'starts_at', 'expires_at'];
    protected function casts(): array { return ['starts_at' => 'datetime', 'expires_at' => 'datetime']; }
    public function request() { return $this->belongsTo(AccessRequest::class, 'access_request_id'); }
}
