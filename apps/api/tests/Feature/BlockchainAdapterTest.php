<?php

use App\Services\Blockchain\BlockchainException;
use App\Services\Blockchain\HttpArtworkBlockchain;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    config([
        'blockchain.adapter_url' => 'http://adapter.test',
        'blockchain.adapter_token' => 'local-test-token',
        'blockchain.chain_id' => 1337,
        'blockchain.contract_address' => '0x'.str_repeat('c', 40),
        'blockchain.timeout' => 5,
    ]);
});

test('adapter health rejects the wrong chain and contract', function () {
    Http::fake(['adapter.test/health' => Http::response([
        'chain_id' => 1,
        'contract_address' => '0x'.str_repeat('d', 40),
    ])]);

    expect(fn () => app(HttpArtworkBlockchain::class)->health())
        ->toThrow(BlockchainException::class, 'Blockchain network configuration mismatch.');
});

test('adapter registration checks health and submits a bytes32 digest', function () {
    Http::fake([
        'adapter.test/health' => Http::response([
            'chain_id' => 1337,
            'contract_address' => '0x'.str_repeat('c', 40),
        ]),
        'adapter.test/artworks' => function (Request $request) {
            expect($request->hasHeader('Authorization', 'Bearer local-test-token'))->toBeTrue();
            expect($request['file_hash'])->toBe('0x'.str_repeat('a', 64));
            expect($request['creator_address'])->toBe('0x'.str_repeat('b', 40));

            return Http::response([
                'transaction_hash' => '0x'.str_repeat('e', 64),
                'block_number' => 99,
            ]);
        },
    ]);

    $result = app(HttpArtworkBlockchain::class)->register(
        'ART-HTTP-1', '0x'.str_repeat('b', 40), str_repeat('a', 64)
    );

    expect($result)->toBe([
        'transaction_hash' => '0x'.str_repeat('e', 64),
        'block_number' => 99,
    ]);
});

test('adapter maps duplicate registration errors for Laravel clients', function () {
    Http::fake([
        'adapter.test/health' => Http::response([
            'chain_id' => 1337,
            'contract_address' => '0x'.str_repeat('c', 40),
        ]),
        'adapter.test/artworks' => Http::response(['code' => 'artwork_already_registered'], 409),
    ]);

    try {
        app(HttpArtworkBlockchain::class)->register('ART-DUPLICATE', '0x'.str_repeat('b', 40), str_repeat('a', 64));
        test()->fail('Expected a duplicate registration exception.');
    } catch (BlockchainException $exception) {
        expect($exception->errorCode)->toBe('artwork_already_registered');
    }
});

test('adapter maps an unknown transaction outcome for Laravel clients', function () {
    Http::fake([
        'adapter.test/health' => Http::response([
            'chain_id' => 1337,
            'contract_address' => '0x'.str_repeat('c', 40),
        ]),
        'adapter.test/artworks' => Http::response(['code' => 'transaction_outcome_unknown'], 503),
    ]);

    try {
        app(HttpArtworkBlockchain::class)->register('ART-UNKNOWN', '0x'.str_repeat('b', 40), str_repeat('a', 64));
        test()->fail('Expected an unknown transaction outcome exception.');
    } catch (BlockchainException $exception) {
        expect($exception->errorCode)->toBe('transaction_outcome_unknown');
    }
});

test('adapter maps an artwork 404 to an explicit not found error', function () {
    Http::fake([
        'adapter.test/health' => Http::response([
            'chain_id' => 1337,
            'contract_address' => '0x'.str_repeat('c', 40),
        ]),
        'adapter.test/artworks/*' => Http::response(['code' => 'artwork_not_found'], 404),
    ]);

    try {
        app(HttpArtworkBlockchain::class)->get('MISSING-ID');
        test()->fail('Expected a not-found exception.');
    } catch (BlockchainException $exception) {
        expect($exception->notFound)->toBeTrue();
        expect($exception->errorCode)->toBe('artwork_not_found');
    }
});
