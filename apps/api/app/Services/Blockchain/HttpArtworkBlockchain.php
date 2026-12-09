<?php

namespace App\Services\Blockchain;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class HttpArtworkBlockchain implements ArtworkBlockchain
{
    public function health(): array
    {
        $response = $this->request()->get('/health');
        $data = $this->decode($response);

        $expectedChainId = (int) config('blockchain.chain_id');
        if ((int) ($data['chain_id'] ?? 0) !== $expectedChainId) {
            throw new BlockchainException('Blockchain network configuration mismatch.', 'chain_id_mismatch');
        }

        $expectedAddress = strtolower((string) config('blockchain.contract_address'));
        if (strtolower((string) ($data['contract_address'] ?? '')) !== $expectedAddress) {
            throw new BlockchainException('Smart contract configuration mismatch.', 'contract_mismatch');
        }

        return [
            'chain_id' => $expectedChainId,
            'contract_address' => (string) config('blockchain.contract_address'),
        ];
    }

    public function register(string $artworkId, string $creatorAddress, string $fileHash): array
    {
        $this->health();
        $data = $this->decode($this->request()->post('/artworks', [
            'artwork_id' => $artworkId,
            'creator_address' => $creatorAddress,
            'file_hash' => $this->toBytes32($fileHash),
        ]));

        $transactionHash = strtolower((string) ($data['transaction_hash'] ?? ''));
        if (! preg_match('/^0x[a-f0-9]{64}$/', $transactionHash)) {
            throw new BlockchainException('Blockchain adapter returned an invalid transaction hash.', 'invalid_adapter_response');
        }

        $blockNumber = filter_var($data['block_number'] ?? null, FILTER_VALIDATE_INT);
        if ($blockNumber === false || $blockNumber < 0) {
            throw new BlockchainException('Blockchain adapter returned an invalid block number.', 'invalid_adapter_response');
        }

        return ['transaction_hash' => $transactionHash, 'block_number' => $blockNumber];
    }

    public function get(string $artworkId): array
    {
        $this->health();
        $response = $this->request()->get('/artworks/'.rawurlencode($artworkId));

        if ($response->status() === 404) {
            throw new BlockchainException('Artwork was not found on the blockchain.', 'artwork_not_found', true);
        }

        $data = $this->decode($response);
        $blockchainArtworkId = (string) ($data['artwork_id'] ?? '');
        $creatorAddress = strtolower((string) ($data['creator_address'] ?? ''));
        $fileHash = strtolower((string) ($data['file_hash'] ?? ''));
        $registeredAt = filter_var($data['registered_at'] ?? null, FILTER_VALIDATE_INT);

        if ($blockchainArtworkId !== $artworkId
            || ! preg_match('/^0x[a-f0-9]{40}$/', $creatorAddress)
            || ! preg_match('/^0x[a-f0-9]{64}$/', $fileHash)
            || $registeredAt === false
            || $registeredAt < 0) {
            throw new BlockchainException('Blockchain adapter returned invalid artwork data.', 'invalid_adapter_response');
        }

        return [
            'artwork_id' => $blockchainArtworkId,
            'creator_address' => $creatorAddress,
            'file_hash' => substr($fileHash, 2),
            'registered_at' => $registeredAt,
        ];
    }

    private function request(): PendingRequest
    {
        $request = Http::baseUrl(rtrim((string) config('blockchain.adapter_url'), '/'))
            ->acceptJson()
            ->asJson()
            ->timeout((int) config('blockchain.timeout'));

        $token = config('blockchain.adapter_token');
        if (is_string($token) && $token !== '') {
            $request = $request->withToken($token);
        }

        return $request;
    }

    private function decode(Response $response): array
    {
        try {
            $response->throw();
        } catch (ConnectionException $exception) {
            throw new BlockchainException('Blockchain adapter is unavailable.', 'blockchain_unavailable');
        } catch (RequestException $exception) {
            $payload = $exception->response->json();
            $code = is_array($payload) ? ($payload['code'] ?? null) : null;
            if (is_string($code) && (Str::startsWith($code, 'artwork_') || $code === 'transaction_outcome_unknown')) {
                throw new BlockchainException('Blockchain transaction was rejected or needs reconciliation.', $code);
            }

            throw new BlockchainException('Blockchain adapter request failed.', 'blockchain_request_failed');
        }

        $data = $response->json();
        if (! is_array($data)) {
            throw new BlockchainException('Blockchain adapter returned invalid JSON.', 'invalid_adapter_response');
        }

        return $data;
    }

    private function toBytes32(string $hash): string
    {
        $digest = strtolower(preg_replace('/^0x/i', '', $hash) ?? '');
        if (! preg_match('/^[a-f0-9]{64}$/', $digest)) {
            throw new BlockchainException('Invalid SHA-256 digest.', 'invalid_file_hash');
        }

        return '0x'.$digest;
    }
}
