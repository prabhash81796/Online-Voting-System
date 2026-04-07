const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

console.log("🚀 Starting Blockchain Reset & Deployment...");

// 1. Run Truffle Migrate
console.log("📦 Deploying Smart Contract to Ganache...");
exec('npx truffle migrate --network development --reset', (error, stdout, stderr) => {
    if (error) {
        console.error(`❌ Deployment Error: ${error.message}`);
        return;
    }
    if (stderr) {
        console.log(`⚠️  Truffle Output:\n${stderr}`);
    }
    console.log(stdout);

    // 2. Read the new build artifact
    const artifactPath = path.join(__dirname, '..', 'build', 'contracts', 'VotingContract.json');

    try {
        if (!fs.existsSync(artifactPath)) {
            throw new Error("Artifact not found! Did deployment fail?");
        }

        const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
        const networkId = '5777'; // Default Ganache Network ID, or find dynamically

        // Find the latest network deployment
        const networks = artifact.networks;
        const latestNetworkId = Object.keys(networks).pop();

        if (!latestNetworkId) {
            throw new Error("No network deployment found in artifact!");
        }

        const contractAddress = networks[latestNetworkId].address;
        console.log(`✅ Contract Deployed at: ${contractAddress}`);

        // 3. Update config/blockchain.json
        const configPath = path.join(__dirname, '..', 'config', 'blockchain.json');

        const newConfig = {
            rpcUrl: "http://127.0.0.1:7545",
            contractAddress: contractAddress,
            contractABI: artifact.abi,
            walletPrivateKey: "YOUR_GANACHE_PRIVATE_KEY_HERE" // User must update this once if needed, but for local ganache we usually use unlocked accounts in newer web3, or hardcode one test key.
        };

        // Preserve existing private key if file exists
        if (fs.existsSync(configPath)) {
            const currentConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            if (currentConfig.walletPrivateKey && currentConfig.walletPrivateKey !== "YOUR_GANACHE_PRIVATE_KEY_HERE") {
                newConfig.walletPrivateKey = currentConfig.walletPrivateKey;
            }
        }

        fs.writeFileSync(configPath, JSON.stringify(newConfig, null, 2));
        console.log("✨ config/blockchain.json updated successfully!");
        console.log("👉 You can now restart your backend: node server.js");

    } catch (err) {
        console.error("❌ Configuration Update Failed:", err.message);
    }
});
