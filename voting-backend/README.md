# 🗳️ Online Voting System with Blockchain Integration

Secure biometric voting system with face recognition and blockchain vote storage on Polygon Mumbai Testnet.

## 🎯 Features

- **Biometric Authentication**: Face recognition with 3-angle capture
- **Blockchain Vote Storage**: Immutable votes on Polygon Mumbai
- **One Vote Per User**: Enforced on both MongoDB and blockchain
- **7 Political Parties**: BJP, Congress, AAP, TDP, YSRCP, Others, NOTA
- **Transaction Transparency**: View votes on Polygonscan
- **Secure Hashing**: Aadhaar & mobile numbers hashed with SHA-256

## 📁 Project Structure

```
VotingApp/                  # React Native frontend
├── app/
│   ├── login.tsx          # Login page
│   ├── face_verification.tsx  # Face verification
│   ├── (tabs)/vote.tsx    # Voting page
│   └── vote-success.tsx   # Success page with TX details
└── utils/
    └── userStorage.ts     # AsyncStorage helper

face-ml-service/           # Python ML service
├── app.py                # Flask server
└── face_features.py      # Face feature extraction

voting-backend/            # Node.js backend
├── contracts/
│   └── VotingContract.sol # Smart contract
├── services/
│   └── blockchainService.js  # Web3.js integration
├── models/
│   └── user.js           # MongoDB schema
├── migrations/
│   └── 1_deploy_contracts.js
├── truffle-config.js
└── server.js             # Express API
```

## 🚀 Quick Start

### Prerequisites
- Node.js v16+
- MongoDB
- Python 3.8+
- MetaMask wallet with Mumbai test MATIC
- Real mobile device for testing

### Installation

1. **Get Test MATIC**
   ```
   Visit: https://faucet.polygon.technology/
   Select Mumbai network
   Request 0.5 MATIC (free)
   ```

2. **Backend Setup**
   ```powershell
   cd voting-backend
   npm install
   
   # Create .env file with your MetaMask private key
   echo PRIVATE_KEY=your_key > .env
   echo BACKEND_PRIVATE_KEY=your_key >> .env
   
   # Deploy smart contract
   npx truffle compile
   npx truffle migrate --network mumbai
   
   # Start server
   node server.js
   ```

3. **ML Service**
   ```powershell
   cd face-ml-service
   python app.py
   ```

4. **Frontend**
   ```powershell
   cd VotingApp
   npm install
   npm start
   ```

## 📖 Full Documentation

- **[Deployment Guide](deployment_guide.md)** - Complete step-by-step setup
- **[Implementation Plan](implementation_plan.md)** - Technical architecture
- **[Task Checklist](task.md)** - Development progress

## 🔗 API Endpoints

```
POST /save-face-vector      # Register user
POST /verify-login-face     # Login verification
POST /cast-vote             # Cast vote on blockchain
POST /has-voted             # Check if user voted
GET  /parties               # Get all parties
GET  /voting-results        # Get blockchain results
```

## 🎨 Tech Stack

**Frontend**:
- React Native (Expo)
- TypeScript
- AsyncStorage

**Backend**:
- Node.js + Express
- MongoDB (user data)
- Web3.js (blockchain)
- Polygon Mumbai Testnet

**ML Service**:
- Python + Flask
- Face recognition
- Cryptography (Fernet)

**Blockchain**:
- Solidity smart contract
- Truffle framework
- Polygon Mumbai (testnet)

## 🔒 Security

- Aadhaar & mobile numbers hashed (SHA-256)
- Face vectors encrypted (Fernet)
- Private keys in `.env` (never commit!)
- One vote per user enforced on-chain
- Immutable blockchain storage

## 🧪 Testing

1. Register with Aadhaar + Mobile + Face
2. Login with same credentials
3. Vote for a party
4. Verify on Polygonscan: https://mumbai.polygonscan.com/
5. Try to vote again → Should fail

## 📊 Blockchain Contract

**Contract Address**: (deployed to Mumbai testnet)
**Functions**:
- `castVote(userId, partyId)` - Record vote
- `getVotesByParty(partyId)` - Get votes
- `hasUserVoted(userId)` - Check voted status
- `getAllParties()` - Get party list

## 🌐 Production Deployment

For production, migrate to:
- **Polygon Mainnet** (~$0.01/vote)
- **Private Blockchain** (Hyperledger Besu)

## 📝 License

Educational project for blockchain voting demonstration.

## 🙏 Credits

- Polygon Mumbai Testnet (free blockchain)
- Truffle Suite (smart contract framework)
- Web3.js (Ethereum JavaScript API)

---

**Made with** 💙 **and blockchain technology**
