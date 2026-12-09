import crypto from 'node:crypto';
import express from 'express';
import { isAddress, isHexString } from 'ethers';

export function timingSafeBearerToken(header, expectedToken) {
  if (typeof header !== 'string' || typeof expectedToken !== 'string') return false;
  const [scheme, token, ...extra] = header.split(' ');
  if (scheme !== 'Bearer' || !token || extra.length > 0) return false;

  const expected = Buffer.from(expectedToken);
  const actual = Buffer.from(token);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function sendError(response, status, code) {
  response.status(status).json({ code });
}

function validateArtworkId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 255;
}

function normalizeHash(value) {
  if (typeof value !== 'string') return null;
  const hash = value.startsWith('0x') ? value : `0x${value}`;
  return isHexString(hash, 32) ? hash.toLowerCase() : null;
}

function normalizeContractArtwork(artwork) {
  if (!artwork || artwork.exists !== true) {
    const error = new Error('Artwork is not registered.');
    error.code = 'artwork_not_found';
    throw error;
  }

  return {
    artwork_id: artwork.artworkId,
    creator_address: artwork.creator.toLowerCase(),
    file_hash: artwork.fileHash.toLowerCase(),
    registered_at: Number(artwork.registeredAt),
  };
}

export function createAdapterApp({
  expectedChainId,
  contractAddress,
  adapterToken,
  bodyLimit = 16384,
  provider,
  signer,
  registry,
}) {
  const app = express();
  const pendingArtworkIds = new Set();
  app.disable('x-powered-by');
  app.use(express.json({ limit: bodyLimit, strict: true }));

  const requireAuth = (request, response, next) => {
    if (!timingSafeBearerToken(request.get('authorization'), adapterToken)) {
      return sendError(response, 401, 'unauthorized');
    }
    return next();
  };

  const checkChain = async () => {
    const network = await provider.getNetwork();
    if (Number(network.chainId) !== expectedChainId) {
      const error = new Error('Configured blockchain network does not match the RPC network.');
      error.code = 'chain_id_mismatch';
      throw error;
    }
  };

  app.get('/health', requireAuth, async (_request, response) => {
    try {
      await checkChain();
      const code = await provider.getCode(contractAddress);
      if (code === '0x') return sendError(response, 503, 'contract_unavailable');

      return response.json({ chain_id: expectedChainId, contract_address: contractAddress.toLowerCase() });
    } catch {
      return sendError(response, 503, 'blockchain_unavailable');
    }
  });

  app.post('/artworks', requireAuth, async (request, response) => {
    const { artwork_id: artworkId, creator_address: creatorAddress, file_hash: rawHash } = request.body ?? {};
    const fileHash = normalizeHash(rawHash);

    if (!validateArtworkId(artworkId) || !isAddress(creatorAddress ?? '') || !fileHash) {
      return sendError(response, 422, 'invalid_artwork_payload');
    }

    if (pendingArtworkIds.has(artworkId)) {
      return sendError(response, 409, 'artwork_registration_in_progress');
    }
    pendingArtworkIds.add(artworkId);

    try {
      await checkChain();
      const authorized = await registry.authorizedRegistrars(signer.address);
      if (!authorized) return sendError(response, 503, 'signer_not_authorized');

      try {
        const existing = await registry.getArtwork(artworkId);
        if (existing?.exists) return sendError(response, 409, 'artwork_already_registered');
      } catch (error) {
        const reason = String(error?.reason ?? error?.shortMessage ?? error?.message ?? '');
        if (reason.includes('Artwork not found')) {
          // The contract uses this revert to indicate that the ID is available.
        } else {
          return sendError(response, 503, 'blockchain_unavailable');
        }
      }

      const transaction = await registry.registerArtwork(artworkId, creatorAddress, fileHash);
      const receipt = await transaction.wait();
      if (!receipt || receipt.status !== 1) return sendError(response, 502, 'transaction_failed');

      return response.status(201).json({
        transaction_hash: receipt.hash.toLowerCase(),
        block_number: Number(receipt.blockNumber),
      });
    } catch (error) {
      if (error?.code === 'chain_id_mismatch') return sendError(response, 503, 'chain_id_mismatch');
      if (error?.code === 'TRANSACTION_REPLACED' && error?.receipt?.status === 1) {
        return response.status(201).json({
          transaction_hash: error.receipt.hash.toLowerCase(),
          block_number: Number(error.receipt.blockNumber),
        });
      }

      const reason = String(error?.shortMessage ?? error?.reason ?? error?.message ?? '').toLowerCase();
      if (reason.includes('artwork already registered')) {
        return sendError(response, 409, 'artwork_already_registered');
      }

      try {
        const recorded = await registry.getArtwork(artworkId);
        if (recorded?.exists) return sendError(response, 409, 'artwork_already_registered');
      } catch (reconciliationError) {
        const reconciliationReason = String(
          reconciliationError?.reason ?? reconciliationError?.shortMessage ?? reconciliationError?.message ?? '',
        );
        if (!reconciliationReason.includes('Artwork not found')) {
          return sendError(response, 503, 'transaction_outcome_unknown');
        }
      }

      return sendError(response, 502, 'blockchain_transaction_failed');
    } finally {
      pendingArtworkIds.delete(artworkId);
    }
  });

  app.get('/artworks/:artworkId', requireAuth, async (request, response) => {
    const { artworkId } = request.params;
    if (!validateArtworkId(artworkId)) return sendError(response, 422, 'invalid_artwork_id');

    try {
      await checkChain();
      const artwork = await registry.getArtwork(artworkId);
      return response.json(normalizeContractArtwork(artwork));
    } catch (error) {
      if (error?.code === 'artwork_not_found' || error?.reason === 'Artwork not found') {
        return sendError(response, 404, 'artwork_not_found');
      }
      if (error?.code === 'chain_id_mismatch') return sendError(response, 503, 'chain_id_mismatch');
      return sendError(response, 503, 'blockchain_unavailable');
    }
  });

  app.use((error, _request, response, _next) => {
    if (error?.type === 'entity.too.large') return sendError(response, 413, 'request_too_large');
    if (error instanceof SyntaxError && 'body' in error) return sendError(response, 400, 'invalid_json');
    return sendError(response, 500, 'internal_error');
  });

  return app;
}
