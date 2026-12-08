<?php

return [
    'rpc_url' => env('BLOCKCHAIN_RPC_URL', 'http://localhost:8545'),
    'chain_id' => (int) env('BLOCKCHAIN_CHAIN_ID', 1337),
    'contract_address' => env('ARTWORK_REGISTRY_ADDRESS'),
    'signer_private_key' => env('BLOCKCHAIN_SIGNER_PRIVATE_KEY'),
    'adapter_url' => env('BLOCKCHAIN_ADAPTER_URL', 'http://127.0.0.1:3001'),
    'adapter_token' => env('BLOCKCHAIN_ADAPTER_TOKEN'),
    'timeout' => (int) env('BLOCKCHAIN_TIMEOUT', 30),
];
