const Web3Stack = require("web3");
const Web3 = Web3Stack.Web3 || Web3Stack;
console.log("🔍 Web3 object type:", typeof Web3);
const fs = require("fs");
const path = require("path");
require("dotenv").config();

/**
 * Blockchain Service for Polygon Mumbai Testnet
 * Handles all smart contract interactions
 */
class BlockchainService {
    constructor() {
        this.web3 = null;
        this.contract = null;
        this.account = null;
        this.config = null;
    }

    /**
     * Initialize Web3 and connect to Polygon Mumbai
     */
    async initialize() {
        try {
            // Load blockchain config
            const configPath = path.join(__dirname, "../config/blockchain.json");
            this.config = JSON.parse(fs.readFileSync(configPath, "utf8"));

            // Initialize Web3
            this.web3 = new Web3(this.config.rpcUrl);

            // Set up account from private key or use Ganache default account
            const privateKey = process.env.BACKEND_PRIVATE_KEY;

            if (privateKey) {
                // Use provided private key (for Mumbai/production)
                const account = this.web3.eth.accounts.privateKeyToAccount(
                    privateKey.startsWith("0x") ? privateKey : `0x${privateKey}`
                );
                this.web3.eth.accounts.wallet.add(account);
                this.account = account.address;
            } else {
                // Use Ganache's first default account
                const accounts = await this.web3.eth.getAccounts();
                this.account = accounts[0];
                console.log("⚠️  Using Ganache default account (no private key needed)");
            }

            // Load contract
            console.log("🔍 Checking config:", {
                address: this.config.contractAddress,
                abiLength: this.config.contractABI ? this.config.contractABI.length : "undefined"
            });

            if (!this.config.contractAddress || !this.config.contractABI || !this.config.contractABI.length) {
                throw new Error(`Contract not deployed. Address: ${this.config.contractAddress}, ABI Length: ${this.config.contractABI ? this.config.contractABI.length : "N/A"}`);
            }

            this.contract = new this.web3.eth.Contract(
                this.config.contractABI,
                this.config.contractAddress
            );

            console.log("✅ Blockchain service initialized");
            console.log(`📍 Network: ${this.config.networkName}`);
            console.log(`📍 Contract: ${this.config.contractAddress}`);
            console.log(`📍 Account: ${this.account}`);

            return true;
        } catch (error) {
            console.error("❌ Blockchain initialization error:", error.message);
            throw error;
        }
    }

    /**
     * Cast a vote on the blockchain
     * @param {string} aadhaarHash - Hashed Aadhaar (bytes32)
     * @param {number} partyId - Party ID (1-7)
     * @returns {object} Transaction receipt
     */
    async castVote(aadhaarHash, partyId) {
        try {
            if (!this.contract) {
                throw new Error("Blockchain not initialized");
            }

            // Check if user has already voted
            const hasVoted = await this.contract.methods
                .hasUserVoted(aadhaarHash)
                .call();

            if (hasVoted) {
                throw new Error("User has already voted on blockchain");
            }

            // Cast vote
            const tx = await this.contract.methods
                .castVote(aadhaarHash, partyId)
                .send({
                    from: this.account,
                    gas: 200000
                });

            console.log(`✅ Vote cast successfully. TX: ${tx.transactionHash}`);

            return {
                success: true,
                transactionHash: tx.transactionHash,
                blockNumber: tx.blockNumber.toString(),
                explorerUrl: `${this.config.explorerUrl}/tx/${tx.transactionHash}`
            };
        } catch (error) {
            console.error("❌ Cast vote error:", error.message);
            throw error;
        }
    }

    /**
     * Check if user has voted
     * @param {string} aadhaarHash - Hashed Aadhaar
     * @returns {boolean}
     */
    async hasUserVoted(aadhaarHash) {
        try {
            const voted = await this.contract.methods
                .hasUserVoted(aadhaarHash)
                .call();
            return voted;
        } catch (error) {
            console.error("❌ Check voted error:", error.message);
            throw error;
        }
    }

    /**
     * Get vote count for a party
     * @param {number} partyId - Party ID
     * @returns {number} Vote count
     */
    async getPartyVoteCount(partyId) {
        try {
            const count = await this.contract.methods
                .getPartyVoteCount(partyId)
                .call();
            return Number(count);
        } catch (error) {
            console.error(`❌ Get vote count error for party ${partyId}:`, error.message);
            throw error;
        }
    }

    /**
     * Get all votes for a party
     * @param {number} partyId - Party ID
     * @returns {array} Array of votes
     */
    async getVotesByParty(partyId) {
        try {
            const votes = await this.contract.methods
                .getVotesByParty(partyId)
                .call();

            return votes.map(vote => {
                const date = new Date(Number(vote.timestamp) * 1000);
                // Format: DD/MM/YYYY HH:MM:SS
                const formattedDate = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`;

                return {
                    userId: vote.userId,
                    partyId: Number(vote.partyId),
                    timestamp: formattedDate
                };
            });
        } catch (error) {
            console.error(`❌ Get votes error for party ${partyId}:`, error.message);
            throw error;
        }
    }

    /**
     * Get party details
     * @param {number} partyId - Party ID
     * @returns {object} Party details
     */
    async getParty(partyId) {
        try {
            const party = await this.contract.methods.getParty(partyId).call();
            console.log(`🔍 Party ${partyId} raw data:`, party);
            return {
                id: Number(party.id),
                name: party.name,
                voteCount: Number(party.voteCount)
            };
        } catch (error) {
            console.error(`❌ Get party error for ID ${partyId}:`, error.message);
            throw error;
        }
    }

    /**
     * Get all parties
     * @returns {array} Array of all parties
     */
    async getAllParties() {
        try {
            console.log("🔍 Fetching all party IDs...");
            const partyIds = await this.contract.methods.getAllPartyIds().call();
            console.log("🔍 Party IDs found:", partyIds);
            const parties = [];

            for (const id of partyIds) {
                const party = await this.getParty(id);
                parties.push(party);
            }

            return parties;
        } catch (error) {
            console.error("❌ Get all parties error:", error.message);
            throw error;
        }
    }

    /**
     * Get voting results (all parties with vote counts)
     * @returns {array} Voting results
     */
    async getVotingResults() {
        try {
            const parties = await this.getAllParties();
            const results = [];

            for (const party of parties) {
                const votes = await this.getVotesByParty(party.id);
                results.push({
                    partyId: party.id,
                    partyName: party.name,
                    voteCount: party.voteCount,
                    votes: votes
                });
            }

            return results;
        } catch (error) {
            console.error("❌ Get results error:", error.message);
            throw error;
        }
    }
}

// Export singleton instance
const blockchainService = new BlockchainService();
module.exports = blockchainService;
