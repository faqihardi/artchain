<?php

namespace App\Services;

use App\Models\Artwork;
use App\Models\VerificationLog;
use App\Services\Blockchain\ArtworkBlockchain;
use App\Services\Blockchain\BlockchainException;
use Illuminate\Http\UploadedFile;

class ArtworkVerificationService
{
    public function __construct(private readonly ArtworkBlockchain $blockchain) {}

    public function verify(string $artworkId, UploadedFile $file): array
    {
        $submittedHash = hash_file('sha256', $file->getRealPath());
        if (! is_string($submittedHash)) {
            throw new \RuntimeException('Unable to hash uploaded file.');
        }

        $artwork = Artwork::query()->where('artwork_id', $artworkId)->first();
        $blockchainData = null;
        try {
            $blockchainData = $this->blockchain->get($artworkId);
        } catch (BlockchainException $exception) {
            if (! $exception->notFound) {
                throw $exception;
            }
        }

        $result = match (true) {
            $blockchainData === null => 'not_found',
            hash_equals($blockchainData['file_hash'], $submittedHash) => 'verified',
            default => 'tampered',
        };

        VerificationLog::query()->create([
            'artwork_id' => $artwork?->id,
            'submitted_artwork_id' => $artworkId,
            'submitted_hash' => $submittedHash,
            'blockchain_hash' => $blockchainData['file_hash'] ?? null,
            'result' => $result,
            'verified_at' => now(),
        ]);

        return [
            'artwork_id' => $artworkId,
            'result' => strtoupper($result),
            'submitted_hash' => $submittedHash,
            'blockchain_hash' => $blockchainData['file_hash'] ?? null,
            'artwork' => $blockchainData === null ? null : [
                'creator_address' => $blockchainData['creator_address'],
                'registered_at' => $blockchainData['registered_at'],
            ],
        ];
    }
}
