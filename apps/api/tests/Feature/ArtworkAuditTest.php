<?php

use App\Models\Artwork;
use App\Models\User;
use App\Services\Blockchain\ArtworkBlockchain;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

function auditCreator(): User
{
    return User::factory()->create([
        'blockchain_address' => '0x'.bin2hex(random_bytes(20)),
    ]);
}

function auditArtwork(User $user, string $hash, string $path = 'artworks/1/work.png'): Artwork
{
    return Artwork::query()->create([
        'artwork_id' => 'ART-AUDIT-1',
        'user_id' => $user->id,
        'title' => 'Audit fixture',
        'file_path' => $path,
        'original_filename' => 'work.png',
        'mime_type' => 'image/png',
        'file_size' => 4,
        'file_hash' => $hash,
        'registration_status' => 'confirmed',
    ]);
}

test('creator audit reports matching database file and blockchain metadata', function () {
    Storage::fake('local');
    $contents = "\x89PNG\r\n\x1a\nvalid-test-image";
    $hash = hash('sha256', $contents);
    $user = auditCreator();
    $artwork = auditArtwork($user, $hash);
    Storage::disk('local')->put($artwork->file_path, $contents);

    $blockchain = Mockery::mock(ArtworkBlockchain::class);
    $blockchain->shouldReceive('get')->once()->with($artwork->artwork_id)->andReturn([
        'artwork_id' => $artwork->artwork_id,
        'creator_address' => strtolower($user->blockchain_address),
        'file_hash' => $hash,
        'registered_at' => 123,
    ]);
    app()->instance(ArtworkBlockchain::class, $blockchain);

    $this->actingAs($user, 'sanctum')->postJson('/api/artworks/'.$artwork->id.'/audit')
        ->assertOk()
        ->assertJsonPath('data.integrity', 'MATCH')
        ->assertJsonPath('data.mismatches', []);
});

test('creator audit reports database or stored file tampering', function () {
    Storage::fake('local');
    $user = auditCreator();
    $databaseHash = str_repeat('a', 64);
    $chainHash = str_repeat('b', 64);
    $artwork = auditArtwork($user, $databaseHash);
    Storage::disk('local')->put($artwork->file_path, 'changed file content');

    $blockchain = Mockery::mock(ArtworkBlockchain::class);
    $blockchain->shouldReceive('get')->once()->andReturn([
        'artwork_id' => $artwork->artwork_id,
        'creator_address' => '0x'.str_repeat('c', 40),
        'file_hash' => $chainHash,
        'registered_at' => 123,
    ]);
    app()->instance(ArtworkBlockchain::class, $blockchain);

    $this->actingAs($user, 'sanctum')->postJson('/api/artworks/'.$artwork->id.'/audit')
        ->assertOk()
        ->assertJsonPath('data.integrity', 'MISMATCH')
        ->assertJsonPath('data.mismatches', ['file_hash', 'creator_address', 'stored_file_hash']);
});

test('creator cannot audit another users artwork', function () {
    Storage::fake('local');
    $owner = auditCreator();
    $otherUser = auditCreator();
    $artwork = auditArtwork($owner, str_repeat('a', 64));

    $blockchain = Mockery::mock(ArtworkBlockchain::class);
    $blockchain->shouldNotReceive('get');
    app()->instance(ArtworkBlockchain::class, $blockchain);

    $this->actingAs($otherUser, 'sanctum')
        ->postJson('/api/artworks/'.$artwork->id.'/audit')
        ->assertNotFound();
});
