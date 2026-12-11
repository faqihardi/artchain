<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Artwork;
use App\Services\ArtworkRegistrationService;
use App\Services\ArtworkVerificationService;
use App\Services\Blockchain\BlockchainException;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ArtworkController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $artworks = $request->user()->artworks()
            ->with('blockchainTransactions')
            ->latest()
            ->paginate(15);

        return response()->json($artworks);
    }

    public function store(Request $request, ArtworkRegistrationService $registration): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:10000'],
            'file' => [
                'required', 'file', 'max:10240',
                'mimetypes:image/jpeg,image/png,image/gif,image/webp,application/pdf',
            ],
        ]);

        try {
            $artwork = $registration->register($request->user(), $validated, $request->file('file'));
        } catch (BlockchainException $exception) {
            $status = in_array($exception->errorCode, ['artwork_already_registered', 'artwork_registration_in_progress'], true) ? 409 : 503;

            return response()->json([
                'message' => 'Artwork could not be registered on the blockchain.',
                'code' => $exception->errorCode,
            ], $status);
        }

        return response()->json(['data' => $this->artworkData($artwork)], 201);
    }

    public function show(Request $request, Artwork $artwork): JsonResponse
    {
        abort_unless($artwork->user_id === $request->user()->id, 404);

        return response()->json([
            'data' => $this->artworkData($artwork->load('blockchainTransactions')),
        ]);
    }

    public function file(Request $request, Artwork $artwork): StreamedResponse
    {
        $token = $request->bearerToken() ?? (string) $request->query('token');
        $accessToken = $token !== '' ? PersonalAccessToken::findToken($token) : null;
        abort_if($accessToken === null, 401);
        abort_unless($accessToken->tokenable_type === User::class && $accessToken->tokenable_id === $artwork->user_id, 404);
        abort_unless(Storage::disk('local')->exists($artwork->file_path), 404);

        return Storage::disk('local')->response($artwork->file_path, $artwork->original_filename);
    }

    public function audit(Request $request, Artwork $artwork, ArtworkVerificationService $verification): JsonResponse
    {
        abort_unless($artwork->user_id === $request->user()->id, 404);

        try {
            return response()->json(['data' => $verification->audit($artwork->load('user'))]);
        } catch (BlockchainException $exception) {
            if ($exception->notFound) {
                return response()->json([
                    'message' => 'Artwork record is missing from the blockchain.',
                    'code' => $exception->errorCode,
                ], 404);
            }

            return response()->json([
                'message' => 'Blockchain verification service is unavailable.',
                'code' => $exception->errorCode,
            ], 503);
        }
    }

    public function verify(Request $request, ArtworkVerificationService $verification): JsonResponse
    {
        $validated = $request->validate([
            'artwork_id' => ['required', 'string', 'max:255'],
            'file' => [
                'required', 'file', 'max:10240',
                'mimetypes:image/jpeg,image/png,image/gif,image/webp,application/pdf',
            ],
        ]);

        try {
            return response()->json([
                'data' => $verification->verify($validated['artwork_id'], $request->file('file')),
            ]);
        } catch (BlockchainException $exception) {
            return response()->json([
                'message' => 'Blockchain verification service is unavailable.',
                'code' => $exception->errorCode,
            ], 503);
        }
    }

    private function artworkData(Artwork $artwork): array
    {
        $transaction = $artwork->blockchainTransactions->sortByDesc('id')->first();

        return [
            'id' => $artwork->id,
            'artwork_id' => $artwork->artwork_id,
            'title' => $artwork->title,
            'description' => $artwork->description,
            'original_filename' => $artwork->original_filename,
            'mime_type' => $artwork->mime_type,
            'file_size' => $artwork->file_size,
            'file_hash' => $artwork->file_hash,
            'creator_address' => $artwork->user->blockchain_address,
            'registration_status' => $artwork->registration_status,
            'transaction' => $transaction ? [
                'transaction_hash' => $transaction->transaction_hash,
                'block_number' => $transaction->block_number,
                'status' => $transaction->status,
            ] : null,
            'created_at' => $artwork->created_at,
        ];
    }
}
