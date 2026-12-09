<?php

namespace App\Services;

use App\Models\Artwork;
use App\Models\VerificationLog;
use App\Services\Blockchain\ArtworkBlockchain;
use App\Services\Blockchain\BlockchainException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class ArtworkVerificationService
{
    public function __construct(private readonly ArtworkBlockchain $blockchain) {}

    public function audit(Artwork $artwork): array
    {
        $blockchainData = $this->blockchain->get($artwork->artwork_id);
        $storedFileHash = null;

        if (Storage::disk('local')->exists($artwork->file_path)) {
            $stream = Storage::disk('local')->readStream($artwork->file_path);
            if (is_resource($stream)) {
                $context = hash_init('sha256');
                hash_update_stream($context, $stream);
                $storedFileHash = hash_final($context);
                fclose($stream);
            }
        }

        $databaseCreatorAddress = strtolower((string) $artwork->user->blockchain_address);
        $mismatches = [];

        if (! hash_equals(strtolower($artwork->file_hash), $blockchainData['file_hash'])) {
            $mismatches[] = 'file_hash';
        }
        if (! hash_equals($databaseCreatorAddress, strtolower($blockchainData['creator_address']))) {
            $mismatches[] = 'creator_address';
        }
        if ($storedFileHash === null || ! hash_equals(strtolower($artwork->file_hash), $storedFileHash)) {
            $mismatches[] = 'stored_file_hash';
        }
        if ($artwork->registration_status !== 'confirmed') {
            $mismatches[] = 'registration_status';
        }

        return [
            'artwork_id' => $artwork->artwork_id,
            'integrity' => $mismatches === [] ? 'MATCH' : 'MISMATCH',
            'mismatches' => $mismatches,
            'database' => [
                'file_hash' => strtolower($artwork->file_hash),
                'creator_address' => $databaseCreatorAddress,
                'registration_status' => $artwork->registration_status,
            ],
            'stored_file_hash' => $storedFileHash,
            'blockchain' => [
                'file_hash' => $blockchainData['file_hash'],
                'creator_address' => $blockchainData['creator_address'],
                'registered_at' => $blockchainData['registered_at'],
            ],
        ];
    }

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
