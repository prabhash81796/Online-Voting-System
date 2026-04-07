const HDWalletProvider = require('@truffle/hdwallet-provider');
require('dotenv').config();

module.exports = {
    networks: {
        // Polygon Mumbai Testnet
        mumbai: {
            provider: () => new HDWalletProvider(
                process.env.PRIVATE_KEY,
                `https://rpc-mumbai.maticvigil.com/`
            ),
            network_id: 80001,
            confirmations: 2,
            timeoutBlocks: 200,
            skipDryRun: true,
            gas: 6000000,
            gasPrice: 10000000000, // 10 gwei
        },

        // Local Ganache network
        development: {
            host: "127.0.0.1",
            port: 7545,
            network_id: "*",
            gas: 6721975,
            gasPrice: 20000000000
        }
    },

    // Compiler configuration
    compilers: {
        solc: {
            version: "0.8.19",
            settings: {
                optimizer: {
                    enabled: true,
                    runs: 200
                }
            }
        }
    }
};
