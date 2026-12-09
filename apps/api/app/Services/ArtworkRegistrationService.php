<?php

namespace App\Services;

use App\Models\Artwork;
use App\Models\User;
use App\Services\Blockchain\ArtworkBlockchain;
use App\Services\Blockchain\BlockchainException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class ArtworkRegistrationService
{
    public function __construct(private readonly ArtworkBlockchain $blockchain) {}

    public function register(User $user, array $attributes, UploadedFile $file): Artwork
    {
        $fileHash = hash_file('sha256', $file->getRealPath());
        if (! is_string($fileHash)) {
            throw new \RuntimeException('Unable to hash uploaded file.');
        }

        $path = $file->store('artworks/'.$user->id, 'local');
        if (! is_string($path)) {
            throw new \RuntimeException('Unable to store uploaded file.');
        }

        $artwork = null;
        try {
            $artwork = DB::transaction(function () use ($user, $attributes, $file, $fileHash, $path): Artwork {
                $artwork = $user->artworks()->create([
                    'artwork_id' => (string) Str::uuid(),
                    'title' => $attributes['title'],
                    'description' => $attributes['description'] ?? null,
                    'file_path' => $path,
                    'original_filename' => $this->safeOriginalFilename($file),
                    'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
                    'file_size' => $file->getSize(),
                    'file_hash' => $fileHash,
                    'registration_status' => 'pending',
                ]);

                $artwork->blockchainTransactions()->create(['status' => 'pending']);

                return $artwork;
            });
        } catch (Throwable $exception) {
            Storage::disk('local')->delete($path);
            throw $exception;
        }

        try {
            $receipt = $this->blockchain->register(
                $artwork->artwork_id,
                $user->blockchain_address,
                $fileHash,
            );

            DB::transaction(function () use ($artwork, $receipt): void {
                $artwork->update(['registration_status' => 'confirmed']);
                $artwork->blockchainTransactions()->latest('id')->firstOrFail()->update([
                    'transaction_hash' => $receipt['transaction_hash'],
                    'block_number' => $receipt['block_number'],
                    'status' => 'confirmed',
                ]);
            });

            return $artwork->refresh()->load('blockchainTransactions');
        } catch (BlockchainException $exception) {
            $this->markFailed($artwork, $exception->errorCode);
            throw $exception;
        } catch (Throwable $exception) {
            $this->markFailed($artwork, 'blockchain_request_failed');
            throw new BlockchainException('Blockchain registration failed.', 'blockchain_request_failed');
        }
    }

    private function safeOriginalFilename(UploadedFile $file): string
    {
        $filename = basename(str_replace('\\', '/', $file->getClientOriginalName()));
        $filename = preg_replace('/[\\x00-\\x1F\\x7F]/u', '', $filename) ?? '';

        return mb_substr($filename !== '' ? $filename : 'upload', 0, 255);
    }

    private function markFailed(Artwork $artwork, string $errorCode): void
    {
        DB::transaction(function () use ($artwork, $errorCode): void {
            $artwork->update(['registration_status' => 'failed']);
            $artwork->blockchainTransactions()->latest('id')->first()?->update([
                'status' => 'failed',
                'error_code' => $errorCode,
            ]);
        });
    }
}
