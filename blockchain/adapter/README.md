# ArtChain Blockchain Adapter

Private Node.js HTTP service used by Laravel to call the fixed `ArtworkRegistry` contract. It only exposes `/health` and the artwork read/register operations; it is not a general JSON-RPC proxy.

## Setup

```sh
cd blockchain/adapter
npm ci
cp .env.example .env
```

Fill `.env` locally with the Besu RPC URL, Chain ID (`1337`), deployed contract address, application signer private key, and a new random adapter token of at least 32 characters. Do not reuse a token that has been pasted into chat or committed. Keep `.env` untracked.

Set the same adapter URL and token in `apps/api/.env`. The RPC URL and signer private key are needed only by this adapter; Laravel should not receive the signer private key.

## Run

```sh
npm start
```

The service binds to `127.0.0.1:3001` by default. Change `HOST` only when required by a container/network deployment and protect the service with a firewall or private network. Every endpoint requires the bearer token.

## Endpoints

- `GET /health` returns chain ID and contract address after checking the active RPC network and deployed bytecode.
- `POST /artworks` accepts `{ "artwork_id", "creator_address", "file_hash" }`, verifies signer authorization, submits the fixed registration method and waits for a successful receipt.
- `GET /artworks/:artworkId` reads the registered record. Missing records return HTTP 404 and `artwork_not_found`.

Error bodies contain safe codes only. Never log authorization headers, private keys, or full RPC errors.

## Tests

```sh
npm test
```

Tests use mocked provider/contract objects and do not send transactions to Besu. Validate a real local integration separately with Besu running and a deployment address that belongs to that network.
