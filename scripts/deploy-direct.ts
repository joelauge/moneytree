import { toNano, Address, Cell } from 'ton-core';
import { LeefsCoin } from '../wrappers/LeefsCoin/LeefsCoin';

async function deploy() {
    try {
        // Load contract code
        const compiledContract = require('../build/LeefsCoin.compiled.json');
        const code = Cell.fromBoc(Buffer.from(compiledContract.code, 'base64'))[0];

        // Get owner address from environment variable
        const ownerAddress = Address.parse(process.env.OWNER_ADDRESS || '');

        // Create contract instance
        const leefsCoin = LeefsCoin.createFromConfig({
            owner: ownerAddress,
            totalSupply: 0n
        }, code);

        console.log('Contract address:', leefsCoin.address.toString());
        console.log('Please use the following command to deploy:');
        console.log('npx blueprint deploy');

    } catch (error) {
        console.error('Failed to create contract:', error);
    }
}

deploy().catch(console.error); 