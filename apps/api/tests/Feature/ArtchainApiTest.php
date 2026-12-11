<?php

use App\Models\Artwork;
use App\Models\User;
use App\Models\VerificationLog;
use App\Services\Blockchain\ArtworkBlockchain;
use App\Services\Blockchain\BlockchainException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

function fakePng(string $contents = 'artchain-image-content'): UploadedFile
{
    $path = tempnam(sys_get_temp_dir(), 'artchain-test-');
    $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pN8AAAAASUVORK5CYII=', true);
    file_put_contents($path, $png.$contents);

    return new UploadedFile($path, 'artwork.png', 'image/png', null, true);
}

function fakePngHash(string $contents = 'artchain-image-content'): string
{
    $file = fakePng($contents);
    $hash = hash_file('sha256', $file->getRealPath());
    unlink($file->getRealPath());

    return $hash;
}

function creator(array $attributes = []): User
{
    return User::factory()->create(array_merge([
        'blockchain_address' => '0x'.bin2hex(random_bytes(20)),
    ], $attributes));
}

test('creator can register and login with a persistent blockchain identity', function () {
    $response = $this->postJson('/api/register', [
        'name' => 'Creator One',
        'email' => 'creator@example.test',
        'password' => 'StrongPassword1!',
        'password_confirmation' => 'StrongPassword1!',
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.email', 'creator@example.test')
        ->assertJsonPath('data.blockchain_address', fn ($value) => preg_match('/^0x[a-f0-9]{40}$/', $value) === 1)
        ->assertJsonStructure(['token']);

    $address = $response->json('data.blockchain_address');

    $this->postJson('/api/login', [
        'email' => 'creator@example.test',
        'password' => 'StrongPassword1!',
    ])->assertOk()->assertJsonPath('data.blockchain_address', $address);
});

test('login rejects incorrect password without revealing account existence (TC-003)', function () {
    User::factory()->create([
        'email' => 'creator@example.test',
        'password' => 'StrongPassword1!',
        'blockchain_address' => '0x'.bin2hex(random_bytes(20)),
    ]);

    $wrongPassword = $this->postJson('/api/login', [
        'email' => 'creator@example.test',
        'password' => 'WrongPassword1!',
    ]);

    $unknownEmail = $this->postJson('/api/login', [
        'email' => 'ghost@example.test',
        'password' => 'WrongPassword1!',
    ]);

    $wrongPassword->assertStatus(422)
        ->assertJsonValidationErrors(['email'])
        ->assertJsonPath('errors.email.0', 'The provided credentials are incorrect.');

    // Email yang tidak terdaftar mendapat pesan identik (tidak membocorkan keberadaan akun).
    $unknownEmail->assertStatus(422)
        ->assertJsonPath('errors.email.0', $wrongPassword->json('errors.email.0'));
});

test('authenticated creator can upload an artwork and records confirmed transaction', function () {
    Storage::fake('local');
    $user = creator();
    $file = fakePng();
    $expectedHash = hash_file('sha256', $file->getRealPath());

    $blockchain = Mockery::mock(ArtworkBlockchain::class);
    $blockchain->shouldReceive('register')->once()
        ->withArgs(fn ($id, $address, $hash) => $address === $user->blockchain_address && $hash === $expectedHash)
        ->andReturn(['transaction_hash' => '0x'.str_repeat('b', 64), 'block_number' => 42]);
    app()->instance(ArtworkBlockchain::class, $blockchain);

    $response = $this->actingAs($user, 'sanctum')->postJson('/api/artworks', [
        'title' => 'Test artwork',
        'description' => 'A private test upload',
        'file' => $file,
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.registration_status', 'confirmed')
        ->assertJsonPath('data.file_hash', $expectedHash)
        ->assertJsonPath('data.transaction.transaction_hash', '0x'.str_repeat('b', 64));

    $artwork = Artwork::query()->firstOrFail();
    expect($artwork->blockchainTransactions()->first()->block_number)->toBe(42);
    Storage::disk('local')->assertExists($artwork->file_path);
});

test('uploaded original filename is stored without path or control characters', function () {
    Storage::fake('local');
    $user = creator();
    $path = tempnam(sys_get_temp_dir(), 'artchain-name-');
    $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pN8AAAAASUVORK5CYII=', true);
    file_put_contents($path, $png);
    $file = new UploadedFile($path, "../folder/unsafe\nname.png", 'image/png', null, true);

    $blockchain = Mockery::mock(ArtworkBlockchain::class);
    $blockchain->shouldReceive('register')->once()->andReturn([
        'transaction_hash' => '0x'.str_repeat('b', 64),
        'block_number' => 42,
    ]);
    app()->instance(ArtworkBlockchain::class, $blockchain);

    $this->actingAs($user, 'sanctum')->postJson('/api/artworks', [
        'title' => 'Filename safety',
        'file' => $file,
    ])->assertCreated();

    expect(Artwork::query()->firstOrFail()->original_filename)->toBe('unsafename.png');
});

test('artwork registration rejects unsupported files and files over ten megabytes', function () {
    Storage::fake('local');
    $user = creator();
    $blockchain = Mockery::mock(ArtworkBlockchain::class);
    $blockchain->shouldNotReceive('register');
    app()->instance(ArtworkBlockchain::class, $blockchain);

    $this->actingAs($user, 'sanctum')->postJson('/api/artworks', [
        'title' => 'Unsupported',
        'file' => UploadedFile::fake()->create('payload.exe', 2, 'application/x-msdownload'),
    ])->assertUnprocessable()->assertJsonValidationErrors('file');

    $this->actingAs($user, 'sanctum')->postJson('/api/artworks', [
        'title' => 'Too large',
        'file' => UploadedFile::fake()->create('large.pdf', 10241, 'application/pdf'),
    ])->assertUnprocessable()->assertJsonValidationErrors('file');
});

test('failed blockchain submission marks artwork failed and does not return success', function () {
    Storage::fake('local');
    $user = creator();
    $blockchain = Mockery::mock(ArtworkBlockchain::class);
    $blockchain->shouldReceive('register')->once()->andThrow(
        new BlockchainException('Blockchain adapter is unavailable.', 'blockchain_unavailable')
    );
    app()->instance(ArtworkBlockchain::class, $blockchain);

    $this->actingAs($user, 'sanctum')->postJson('/api/artworks', [
        'title' => 'Will fail',
        'file' => fakePng(),
    ])->assertServiceUnavailable()->assertJsonPath('code', 'blockchain_unavailable');

    expect(Artwork::query()->firstOrFail()->registration_status)->toBe('failed');
});

test('unknown blockchain transaction outcome remains failed and is not retried automatically', function () {
    Storage::fake('local');
    $user = creator();
    $blockchain = Mockery::mock(ArtworkBlockchain::class);
    $blockchain->shouldReceive('register')->once()->andThrow(
        new BlockchainException('Outcome requires reconciliation.', 'transaction_outcome_unknown')
    );
    app()->instance(ArtworkBlockchain::class, $blockchain);

    $this->actingAs($user, 'sanctum')->postJson('/api/artworks', [
        'title' => 'Outcome unknown',
        'file' => fakePng(),
    ])->assertServiceUnavailable()->assertJsonPath('code', 'transaction_outcome_unknown');

    $artwork = Artwork::query()->firstOrFail();
    expect($artwork->registration_status)->toBe('failed');
    expect($artwork->blockchainTransactions()->first()->status)->toBe('failed');
});

test('creator can only view their own artworks', function () {
    $owner = creator();
    $other = creator();
    $artwork = Artwork::query()->create([
        'artwork_id' => 'ART-OWNER-1',
        'user_id' => $owner->id,
        'title' => 'Private artwork',
        'file_path' => 'private/file.png',
        'original_filename' => 'file.png',
        'mime_type' => 'image/png',
        'file_size' => 8,
        'file_hash' => str_repeat('a', 64),
        'registration_status' => 'confirmed',
    ]);

    $this->actingAs($other, 'sanctum')->getJson('/api/artworks/'.$artwork->id)->assertNotFound();
    $this->actingAs($owner, 'sanctum')->getJson('/api/artworks/'.$artwork->id)->assertOk();
});

test('verification distinguishes verified tampered and not found and logs results', function () {
    $fileHash = fakePngHash();
    $blockchain = Mockery::mock(ArtworkBlockchain::class);
    $blockchain->shouldReceive('get')->with('ART-1')->andReturn([
        'artwork_id' => 'ART-1', 'creator_address' => '0x'.str_repeat('a', 40),
        'file_hash' => $fileHash, 'registered_at' => 123,
    ]);
    $blockchain->shouldReceive('get')->with('ART-2')->andReturn([
        'artwork_id' => 'ART-2', 'creator_address' => '0x'.str_repeat('a', 40),
        'file_hash' => str_repeat('b', 64), 'registered_at' => 123,
    ]);
    $blockchain->shouldReceive('get')->with('MISSING')->andThrow(
        new BlockchainException('Artwork was not found on the blockchain.', 'artwork_not_found', true)
    );
    app()->instance(ArtworkBlockchain::class, $blockchain);

    $this->postJson('/api/artworks/verify', ['artwork_id' => 'ART-1', 'file' => fakePng()])
        ->assertOk()->assertJsonPath('data.result', 'VERIFIED');
    $this->postJson('/api/artworks/verify', ['artwork_id' => 'ART-2', 'file' => fakePng('different')])
        ->assertOk()->assertJsonPath('data.result', 'TAMPERED');
    $this->postJson('/api/artworks/verify', ['artwork_id' => 'MISSING', 'file' => fakePng()])
        ->assertOk()->assertJsonPath('data.result', 'NOT_FOUND');

    expect(VerificationLog::query()->count())->toBe(3);
});
