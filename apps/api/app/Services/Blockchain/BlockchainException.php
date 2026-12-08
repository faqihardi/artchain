<?php

namespace App\Services\Blockchain;

use RuntimeException;

class BlockchainException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly string $errorCode = 'blockchain_unavailable',
        public readonly bool $notFound = false,
    ) {
        parent::__construct($message);
    }
}
