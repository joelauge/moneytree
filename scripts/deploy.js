const { TonClient, WalletContractV4, internal } = require("ton");
const { mnemonicToPrivateKey } = require("ton-crypto");
const { LeefsCoin } = require("../wrappers/LeefsCoin/LeefsCoin");
require('dotenv').config();

async function deploy() {
    // Initialize TON client
    const client = new TonClient({
        endpoint: process.env.REACT_APP_TON_ENDPOINT || 'https://testnet.toncenter.com/api/v2/jsonRPC',
        apiKey: process.env.REACT_APP_TON_API_KEY,
    });

    // Load the wallet
    const mnemonic = process.env.WALLET_MNEMONIC;
    if (!mnemonic) {
        throw new Error("WALLET_MNEMONIC not found in .env");
    }

    const keyPair = await mnemonicToPrivateKey(mnemonic.split(" "));
    const workchain = 0;
    const wallet = WalletContractV4.create({ workchain, publicKey: keyPair.publicKey });
    
    // Create LEEFS contract
    const leefsCoin = LeefsCoin.createFromConfig({
        owner: wallet.address,
        totalSupply: 0n,
    });

    // Calculate deployment fees
    const stateInit = await leefsCoin.init();
    const deployAmount = BigInt(1e9); // 1 TON
    const fees = BigInt(1e8); // 0.1 TON for fees

    // Create deployment message
    const transfer = internal({
        to: leefsCoin.address,
        value: deployAmount,
        init: stateInit,
        bounce: false,
    });

    // Send deployment transaction
    await wallet.send(client, keyPair.secretKey, transfer);

    console.log('LEEFS contract deployment transaction sent!');
    console.log('Contract address:', leefsCoin.address.toString());
    
    // Wait for deployment
    let attempts = 0;
    while (attempts < 10) {
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 2000));
        const state = await client.getContractState(leefsCoin.address);
        if (state.state === 'active') {
            console.log('Contract successfully deployed!');
            console.log('\nAdd this line to your .env file:');
            console.log(`REACT_APP_LEEFS_CONTRACT_TESTNET=${leefsCoin.address.toString()}`);
            return;
        }
    }
    
    console.log('Warning: Contract deployment is taking longer than expected.');
    console.log('Please check the contract address manually:', leefsCoin.address.toString());
}

deploy().catch(console.error); 