<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'artwork_id', 'submitted_artwork_id', 'submitted_hash', 'blockchain_hash', 'result', 'verified_at',
])]
class VerificationLog extends Model
{
    protected function casts(): array
    {
        return ['verified_at' => 'datetime'];
    }

    public function artwork(): BelongsTo
    {
        return $this->belongsTo(Artwork::class);
    }
}
