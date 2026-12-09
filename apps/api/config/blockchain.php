<?php

return [

    'chain_id' => (int) env('BLOCKCHAIN_CHAIN_ID', 1337),
    'contract_address' => env('ARTWORK_REGISTRY_ADDRESS'),

    'adapter_url' => env('BLOCKCHAIN_ADAPTER_URL', 'http://127.0.0.1:3001'),
    'adapter_token' => env('BLOCKCHAIN_ADAPTER_TOKEN'),
    'timeout' => (int) env('BLOCKCHAIN_TIMEOUT', 30),
];
