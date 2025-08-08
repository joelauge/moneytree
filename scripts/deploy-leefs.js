const { toNano } = require('ton-core');
const { LeefsCoin } = require('../wrappers/LeefsCoin/LeefsCoin');
const { compile } = require('@ton-community/blueprint');

async function run(provider) {
    const leefsCoinCode = await compile('LeefsCoin');

    const leefsCoin = provider.open(
        LeefsCoin.createFromConfig({
            owner: provider.sender().address,
            totalSupply: 0n,
        }, leefsCoinCode)
    );

    await leefsCoin.sendDeploy(provider.sender(), toNano('0.1'));

    await provider.waitForDeploy(leefsCoin.address);

    // Print deployment info
    console.log('LEEFS contract deployed at:', leefsCoin.address.toString());
    console.log('Owner address:', provider.sender().address.toString());
    
    // Instructions for updating environment variables
    console.log('\nAdd these lines to your .env file:');
    if (provider.network() === 'testnet') {
        console.log(`REACT_APP_LEEFS_CONTRACT_TESTNET=${leefsCoin.address.toString()}`);
    } else {
        console.log(`REACT_APP_LEEFS_CONTRACT_MAINNET=${leefsCoin.address.toString()}`);
    }
}

module.exports = { run }; 