// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title VotingContract
 * @dev Secure voting system with immutable vote storage on Polygon Mumbai
 */
contract VotingContract {
    
    // Owner address (backend service)
    address public owner;
    
    // Party struct
    struct Party {
        uint256 id;
        string name;
        uint256 voteCount;
        bool exists;
    }
    
    // Vote struct
    struct Vote {
        bytes32 userId;      // Hashed Aadhaar
        uint256 partyId;
        uint256 timestamp;
    }
    
    // Mappings
    mapping(uint256 => Party) public parties;
    mapping(bytes32 => bool) public hasVoted;
    mapping(uint256 => Vote[]) public votesByParty;
    
    uint256[] public partyIds;
    
    // Events
    event VoteCast(bytes32 indexed userId, uint256 indexed partyId, uint256 timestamp);
    event PartyAdded(uint256 indexed partyId, string partyName);
    
    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    modifier hasNotVoted(bytes32 userId) {
        require(!hasVoted[userId], "User has already voted");
        _;
    }
    
    modifier validParty(uint256 partyId) {
        require(parties[partyId].exists, "Invalid party ID");
        _;
    }
    
    constructor() {
        owner = msg.sender;
        
        // Initialize parties (6 + NOTA)
        addParty(1, "BJP");
        addParty(2, "Congress");
        addParty(3, "AAP");
        addParty(4, "TDP");
        addParty(5, "YSRCP");
        addParty(6, "NOTA");
    }
    
    /**
     * @dev Add a new party (only owner)
     */
    function addParty(uint256 partyId, string memory partyName) public onlyOwner {
        require(!parties[partyId].exists, "Party already exists");
        
        parties[partyId] = Party({
            id: partyId,
            name: partyName,
            voteCount: 0,
            exists: true
        });
        
        partyIds.push(partyId);
        emit PartyAdded(partyId, partyName);
    }
    
    /**
     * @dev Cast a vote
     */
    function castVote(bytes32 userId, uint256 partyId) 
        public 
        onlyOwner 
        hasNotVoted(userId) 
        validParty(partyId) 
    {
        uint256 timestamp = block.timestamp;
        
        // Record vote
        Vote memory newVote = Vote({
            userId: userId,
            partyId: partyId,
            timestamp: timestamp
        });
        
        votesByParty[partyId].push(newVote);
        parties[partyId].voteCount++;
        hasVoted[userId] = true;
        
        emit VoteCast(userId, partyId, timestamp);
    }
    
    /**
     * @dev Get total vote count for a party
     */
    function getPartyVoteCount(uint256 partyId) public view validParty(partyId) returns (uint256) {
        return parties[partyId].voteCount;
    }
    
    /**
     * @dev Get all votes for a party
     */
    function getVotesByParty(uint256 partyId) public view validParty(partyId) returns (Vote[] memory) {
        return votesByParty[partyId];
    }
    
    /**
     * @dev Check if user has voted
     */
    function hasUserVoted(bytes32 userId) public view returns (bool) {
        return hasVoted[userId];
    }
    
    /**
     * @dev Get party details
     */
    function getParty(uint256 partyId) public view validParty(partyId) returns (Party memory) {
        return parties[partyId];
    }
    
    /**
     * @dev Get all party IDs
     */
    function getAllPartyIds() public view returns (uint256[] memory) {
        return partyIds;
    }
    
    /**
     * @dev Get total number of parties
     */
    function getTotalParties() public view returns (uint256) {
        return partyIds.length;
    }
}
