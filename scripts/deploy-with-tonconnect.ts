import { TonClient, Cell, beginCell, Address } from "ton";
import { contractAddress } from "ton-core";
import { TonConnect, Wallet, CHAIN, IStorage } from '@tonconnect/sdk';
import { LeefsCoin } from "../wrappers/LeefsCoin/LeefsCoin";
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from "dotenv";
import QRCode from 'qrcode-terminal';

dotenv.config();

// Simple in-memory storage implementation
class MemoryStorage implements IStorage {
    private data: Record<string, string> = {};

    async setItem(key: string, value: string): Promise<void> {
        this.data[key] = value;
    }

    async getItem(key: string): Promise<string | null> {
        return this.data[key] || null;
    }

    async removeItem(key: string): Promise<void> {
        delete this.data[key];
    }
}

const connector = new TonConnect({
    manifestUrl: process.env.REACT_APP_MANIFEST_URL || 'http://localhost:3000/tonconnect-manifest.json',
    storage: new MemoryStorage()
});

async function deploy() {
    // Initialize TON client
    const client = new TonClient({
        endpoint: process.env.REACT_APP_TON_ENDPOINT || 'https://testnet.toncenter.com/api/v2/jsonRPC',
        apiKey: process.env.REACT_APP_TON_API_KEY,
    });

    // Connect wallet
    console.log('Please connect your wallet using this link or QR code:');

    // Generate a random ID for this connection request
    const requestId = Math.random().toString(36).substring(2, 15);

    // Create connection parameters following TON Connect v2 spec
    const connectRequest = {
        manifestUrl: process.env.REACT_APP_MANIFEST_URL || 'http://localhost:3000/tonconnect-manifest.json',
        items: ['ton_addr']
    };

    // Format URL according to TON Connect v2 spec
    const tonkeeperUrl = `ton-connect://connect?v=2&id=${requestId}&r=${encodeURIComponent(
        JSON.stringify(connectRequest)
    )}`;

    console.log('\nDirect TON Keeper Link:', tonkeeperUrl);
    console.log('\nQR Code:');
    QRCode.generate(tonkeeperUrl, { small: true });
    console.log('\nWaiting for wallet connection...');

    // Wait for wallet connection
    const wallet = await new Promise<Wallet>((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error('Wallet connection timeout. Please try again and make sure to approve the connection in TON Keeper.'));
        }, 120000); // 2 minute timeout

        let checkInterval = setInterval(() => {
            console.log('Waiting for wallet connection...');
        }, 5000);

        connector.onStatusChange((wallet) => {
            if (wallet) {
                clearTimeout(timeout);
                clearInterval(checkInterval);
                resolve(wallet);
            }
        });
    });

    if (!wallet.account) {
        throw new Error('Wallet account not found. Please make sure you have:\n1. Enabled Developer Mode in TON Keeper\n2. Switched to Testnet\n3. Created a testnet wallet\n4. Have some test TON in your wallet');
    }

    // Check if the wallet is on testnet
    if (wallet.account.chain !== CHAIN.TESTNET) {
        throw new Error('Please switch your wallet to Testnet in TON Keeper settings.');
    }

    console.log('\nWallet connected:', wallet.account.address);
    console.log('Network:', wallet.account.chain);
    const ownerAddress = Address.parse(wallet.account.address);
    
    // Load and compile contract
    console.log('Loading compiled contract...');
    const contractPath = path.resolve(__dirname, '../build/LeefsCoin.cell');
    const codeBuffer = fs.readFileSync(contractPath);
    const code = Cell.fromBoc(codeBuffer)[0];
    
    // Create initial data cell
    const initialData = beginCell()
        .storeUint(0, 64) // Initial total supply
        .storeRef(beginCell().storeAddress(ownerAddress).endCell()) // Owner address
        .storeRef(beginCell().endCell()) // Empty dictionary for balances
        .endCell();
    
    // Create LEEFS contract
    const leefsCoin = new LeefsCoin(contractAddress(0, { code, data: initialData }));

    console.log('\nContract details:');
    console.log('Address will be:', leefsCoin.address.toString());
    console.log('Owner will be:', ownerAddress.toString());
    
    // Calculate deployment fees
    const stateInit = {
        code,
        data: initialData
    };
    
    const deployAmount = BigInt(1e9); // 1 TON

    // Create deployment message
    const deployMessage = {
        address: leefsCoin.address.toString(),
        amount: deployAmount.toString(),
        stateInit: beginCell()
            .storeRef(stateInit.code)
            .storeRef(stateInit.data)
            .endCell()
            .toBoc()
            .toString('base64'),
    };

    console.log('\nSending deployment transaction...');
    console.log('Please approve the transaction in your wallet...');
    
    // Send deployment transaction
    await connector.sendTransaction({
        validUntil: Date.now() + 5 * 60 * 1000, // 5 minutes
        messages: [deployMessage],
    });

    console.log('\nDeployment transaction sent!');
    console.log('Contract address:', leefsCoin.address.toString());
    
    // Wait for deployment
    let attempts = 0;
    while (attempts < 10) {
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 2000));
        const state = await client.getContractState(leefsCoin.address);
        if (state.state === 'active') {
            console.log('\nContract successfully deployed!');
            console.log('\nAdd these lines to your .env file:');
            console.log(`REACT_APP_LEEFS_CONTRACT_TESTNET=${leefsCoin.address.toString()}`);
            console.log(`\nYou can now mint LEEFS tokens using your wallet: ${ownerAddress.toString()}`);
            process.exit(0);
        }
        console.log('Waiting for deployment... attempt', attempts);
    }
    
    console.log('\nWarning: Contract deployment is taking longer than expected.');
    console.log('Please check the contract address manually:', leefsCoin.address.toString());
    process.exit(1);
}

deploy().catch(console.error); 