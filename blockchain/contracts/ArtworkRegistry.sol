// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

contract ArtworkRegistry {

    struct Artwork {
        string artworkId;
        address creator;
        bytes32 fileHash;
        uint256 registeredAt;
        bool exists;
    }

    address public owner;

    mapping(bytes32 => Artwork) private artworks;
    mapping(address => bool) public authorizedRegistrars;

    event ArtworkRegistered(
        bytes32 indexed idHash,
        string artworkId,
        address indexed creator,
        bytes32 fileHash,
        uint256 registeredAt
    );

    event RegistrarUpdated(
        address indexed registrar,
        bool authorized
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    modifier onlyRegistrar() {
        require(
            authorizedRegistrars[msg.sender],
            "Not authorized registrar"
        );
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedRegistrars[msg.sender] = true;
    }

    function setRegistrar(
        address registrar,
        bool authorized
    ) external onlyOwner {
        require(registrar != address(0), "Invalid address");

        authorizedRegistrars[registrar] = authorized;

        emit RegistrarUpdated(registrar, authorized);
    }

    function registerArtwork(
        string calldata artworkId,
        address creator,
        bytes32 fileHash
    ) external onlyRegistrar returns (bytes32) {

        require(bytes(artworkId).length > 0, "Empty artwork ID");
        require(creator != address(0), "Invalid creator");
        require(fileHash != bytes32(0), "Empty file hash");

        bytes32 idHash = keccak256(bytes(artworkId));

        require(!artworks[idHash].exists, "Artwork already registered");

        artworks[idHash] = Artwork({
            artworkId: artworkId,
            creator: creator,
            fileHash: fileHash,
            registeredAt: block.timestamp,
            exists: true
        });

        emit ArtworkRegistered(
            idHash,
            artworkId,
            creator,
            fileHash,
            block.timestamp
        );

        return idHash;
    }

    function getArtwork(
        string calldata artworkId
    ) external view returns (Artwork memory) {

        bytes32 idHash = keccak256(bytes(artworkId));

        require(artworks[idHash].exists, "Artwork not found");

        return artworks[idHash];
    }

    function verifyArtwork(
        string calldata artworkId,
        bytes32 currentFileHash
    ) external view returns (bool) {

        bytes32 idHash = keccak256(bytes(artworkId));

        if (!artworks[idHash].exists) {
            return false;
        }

        return artworks[idHash].fileHash == currentFileHash;
    }
}
