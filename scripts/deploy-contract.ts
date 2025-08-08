const { toNano } = require('ton-core');
const { Cell } = require('ton');
const { NetworkProvider } = require('@ton-community/blueprint');
const { LeefsCoin } = require('../wrappers/LeefsCoin/LeefsCoin');

async function run(provider) {
    // Load contract code from the compiled file
    const compiledContract = require('../build/LeefsCoin.compiled.json');
    const code = Cell.fromBoc(Buffer.from(compiledContract.code, 'base64'))[0];

    // Create contract instance
    const leefsCoin = LeefsCoin.createFromConfig({
        owner: provider.sender().address,
        totalSupply: 0n
    }, code);

    // Deploy contract
    const deployAmount = toNano('0.05');
    
    console.log('Deploying contract...');
    
    await provider.deploy(leefsCoin, deployAmount);
    
    // Wait a bit for the transaction to be processed
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Get the deployed contract
    const deployedContract = provider.open(leefsCoin);
    
    console.log('Contract deployed at:', deployedContract.address.toString());
    
    return deployedContract;
}

module.exports = { run }; 