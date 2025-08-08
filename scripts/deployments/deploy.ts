import { toNano } from 'ton-core';
import { LeefsCoin } from '../../wrappers/LeefsCoin/LeefsCoin';
import { compile, NetworkProvider } from '@ton-community/blueprint';

export async function run(provider: NetworkProvider) {
    const leefsCoinCode = await compile('LeefsCoin');

    const initialData = {
        owner: provider.sender().address!,
        totalSupply: 0n,
    };

    console.log('Deploying LEEFS contract with owner:', initialData.owner.toString());

    const leefsCoin = provider.open(LeefsCoin.createFromConfig(initialData, leefsCoinCode));

    await leefsCoin.sendDeploy(provider.sender(), toNano('0.1'));

    await provider.waitForDeploy(leefsCoin.address);

    console.log('LEEFS contract deployed at:', leefsCoin.address.toString());
    
    // Instructions for updating the .env file
    console.log('\nAdd this line to your .env file:');
    console.log(`REACT_APP_LEEFS_CONTRACT_TESTNET=${leefsCoin.address.toString()}`);
} 