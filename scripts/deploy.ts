require('dotenv').config();
const { toNano } = require('ton-core');
const { LeefsCoin } = require('../wrappers/LeefsCoin/LeefsCoin');
const { compile } = require('@ton-community/blueprint');

async function run(provider) {
    try {
        console.log('Starting deployment process...');
        
        // Compile the contract
        console.log('Compiling contract...');
        const leefsCoinCode = await compile('LeefsCoin');
        
        // Get the sender's address
        const sender = provider.sender();
        if (!sender.address) {
            throw new Error('Sender address is required');
        }
        console.log('Sender address:', sender.address.toString());
        
        // Create the contract instance
        console.log('Creating contract instance...');
        const leefsCoin = provider.open(
            LeefsCoin.createFromConfig({
                owner: sender.address,
                totalSupply: 0n
            }, leefsCoinCode)
        );
        
        console.log('Contract address will be:', leefsCoin.address.toString());
        
        // Deploy the contract
        console.log('Deploying contract...');
        await leefsCoin.sendDeploy(provider.sender(), toNano('0.1'));
        
        // Wait for deployment
        console.log('Waiting for deployment to complete...');
        await provider.waitForDeploy(leefsCoin.address);
        
        // Print deployment info
        console.log('\nDeployment successful!');
        console.log('Contract deployed at:', leefsCoin.address.toString());
        console.log('Owner address:', sender.address.toString());
        
        // Instructions for updating environment variables
        console.log('\nAdd these lines to your .env file:');
        if (provider.network() === 'testnet') {
            console.log(`REACT_APP_LEEFS_CONTRACT_TESTNET=${leefsCoin.address.toString()}`);
        } else {
            console.log(`REACT_APP_LEEFS_CONTRACT_MAINNET=${leefsCoin.address.toString()}`);
        }
        
        return leefsCoin;
    } catch (error) {
        console.error('Deployment failed:', error);
        throw error;
    }
}

module.exports = { run }; 