import { TonConnectUI } from '@tonconnect/ui-react';
import { Address, toNano, beginCell } from 'ton';

// Configuration
const MANIFEST_URL = 'https://raw.githubusercontent.com/ton-community/tutorials/main/03-client/test/public/tonconnect-manifest.json';
const CONTRACT_ADDRESS = 'EQBc9CMKAnD7rJ6oLctrFEbw6oO-s5D5gJbKMKcOC6i6veC4';
const TARGET_ADDRESS = '0QBR6XpBM_wpO6CnonTfU24bluKmqVGwDra6uFjZP7xDkZxh';
const AMOUNT = '10';

async function main() {
    // Initialize TonConnect
    const connector = new TonConnectUI({
        manifestUrl: MANIFEST_URL,
        buttonRootId: 'root',
    });

    try {
        // Wait for wallet connection
        await connector.connectWallet();
        console.log('Wallet connected:', connector.account?.address);

        // Prepare transaction parameters
        const transaction = {
            validUntil: Math.floor(Date.now() / 1000) + 600, // 10 minutes from now
            messages: [
                {
                    address: CONTRACT_ADDRESS,
                    amount: toNano('0.05').toString(), // Transaction fee
                    payload: beginCell()
                        .storeUint(1, 32) // op code for mint
                        .storeAddress(Address.parse(TARGET_ADDRESS))
                        .storeCoins(toNano(AMOUNT))
                        .endCell()
                        .toBoc()
                        .toString('base64'),
                },
            ],
        };

        // Send transaction
        console.log('Sending mint transaction...');
        const result = await connector.sendTransaction(transaction);
        console.log('Transaction sent:', result);

    } catch (error) {
        console.error('Error:', error);
    }
}

main(); 