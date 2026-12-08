<?php

namespace App\Services\Blockchain;

interface ArtworkBlockchain
{
    /** @return array{transaction_hash: string, block_number: int} */
    public function register(string $artworkId, string $creatorAddress, string $fileHash): array;

    /** @return array{artwork_id: string, creator_address: string, file_hash: string, registered_at: int} */
    public function get(string $artworkId): array;

    /** @return array{chain_id: int, contract_address: string} */
    public function health(): array;
}
