export const artworkRegistryAbi = [
  'function owner() view returns (address)',
  'function authorizedRegistrars(address) view returns (bool)',
  'function registerArtwork(string artworkId, address creator, bytes32 fileHash) returns (bytes32)',
  'function getArtwork(string artworkId) view returns ((string artworkId, address creator, bytes32 fileHash, uint256 registeredAt, bool exists))',
  'function verifyArtwork(string artworkId, bytes32 currentFileHash) view returns (bool)',
];
