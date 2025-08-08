import { config } from 'dotenv';
import { TonClient } from 'ton';
import { Address, Cell, beginCell } from 'ton-core';
import { LeefsCoin } from '../src/game/wrappers/LeefsCoin/LeefsCoin';

// Load environment variables
config();

const IS_TESTNET = process.env.REACT_APP_TESTNET === 'true';
const LEEFS_CONTRACT_ADDRESS = IS_TESTNET 
    ? process.env.REACT_APP_LEEFS_CONTRACT_TESTNET || ''
    : process.env.REACT_APP_LEEFS_CONTRACT_MAINNET || '';

if (!LEEFS_CONTRACT_ADDRESS) {
    throw new Error(`LEEFS contract address not configured for ${IS_TESTNET ? 'testnet' : 'mainnet'}`);
}

async function main() {
    try {
        const client = new TonClient({
            endpoint: process.env.REACT_APP_TON_ENDPOINT || 'https://testnet.toncenter.com/api/v2/jsonRPC',
            apiKey: process.env.REACT_APP_TON_API_KEY,
        });

        const contractAddress = Address.parse(LEEFS_CONTRACT_ADDRESS);
        console.log('Checking contract state for address:', LEEFS_CONTRACT_ADDRESS);
        console.log('Network:', IS_TESTNET ? 'testnet' : 'mainnet');
        
        const contractState = await client.getContractState(contractAddress);
        console.log('Contract state:', {
            balance: contractState.balance,
            hasCode: !!contractState.code,
            hasData: !!contractState.data,
            state: contractState.state
        });

        if (!contractState.code || !contractState.data) {
            throw new Error('Contract not deployed');
        }

        const codeCell = Cell.fromBoc(contractState.code)[0];
        const dataCell = Cell.fromBoc(contractState.data)[0];
        
        const provider = client.provider(contractAddress, {
            code: codeCell,
            data: dataCell
        });
        
        const leefsCoin = new LeefsCoin(contractAddress);
        
        // Get total supply
        const totalSupply = await leefsCoin.getTotalSupply(provider);
        console.log('Total supply:', totalSupply.toString());
        
        // Get owner
        const owner = await leefsCoin.getOwner(provider);
        console.log('Contract owner:', owner.toString());

    } catch (error) {
        console.error('Error:', error);
    }
}

main(); 