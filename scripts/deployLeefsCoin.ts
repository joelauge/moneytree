import { config } from 'dotenv';
config(); // Load environment variables

import { toNano, Address } from 'ton-core';
import { LeefsCoin } from '../wrappers/LeefsCoin/LeefsCoin';
import { compile, NetworkProvider } from '@ton-community/blueprint';
import { beginCell } from 'ton-core';
import { SendMode } from 'ton-core';

/**
 * @param {import('@ton-community/blueprint').NetworkProvider} provider
 */
export async function run(provider: NetworkProvider) {
    try {
        console.log('Starting deployment process...');
        
        // Compile the contract
        console.log('Compiling contract...');
        const leefsCoinCode = await compile('LeefsCoin');
        if (!leefsCoinCode) {
            throw new Error('Failed to compile contract');
        }
        
        // Get the sender's address
        const sender = provider.sender();
        if (!sender.address) {
            throw new Error('Sender address is required');
        }
        
        // Parse the address string to ensure proper format
        const addressString = sender.address.toString();
        console.log('Raw address string:', addressString);
        
        // Parse the address using Address.parseFriendly
        const { address: ownerAddress } = Address.parseFriendly(addressString);
        console.log('Parsed address:', ownerAddress.toString());
        
        // Create the contract instance
        console.log('Creating contract instance...');
        const leefsCoin = LeefsCoin.createFromConfig({
            owner: ownerAddress,
            totalSupply: 0n
        }, leefsCoinCode);
        
        console.log('Contract address will be:', leefsCoin.address.toString());
        
        // Deploy the contract
        console.log('Deploying contract...');
        const contract = provider.open(leefsCoin);
        await contract.sendDeploy(provider.sender(), toNano('0.1'));
        
        // Wait for deployment
        console.log('Waiting for deployment to complete...');
        await provider.waitForDeploy(leefsCoin.address);
        
        // Print deployment info
        console.log('\nDeployment successful!');
        console.log('Contract deployed at:', leefsCoin.address.toString());
        console.log('Owner address:', ownerAddress.toString());
        
        // Instructions for updating environment variables
        console.log('\nAdd these lines to your .env file:');
        if (provider.network() === 'testnet') {
            console.log(`REACT_APP_LEEFS_CONTRACT_TESTNET=${leefsCoin.address.toString()}`);
        } else {
            console.log(`REACT_APP_LEEFS_CONTRACT_MAINNET=${leefsCoin.address.toString()}`);
        }
        
        // Return the contract instance
        return leefsCoin;
    } catch (error) {
        console.error('Deployment failed:', error);
        throw error;
    }
} 