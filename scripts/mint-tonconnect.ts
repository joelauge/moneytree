import { TonConnectUI } from '@tonconnect/ui-react';
import { Address, beginCell, toNano } from 'ton-core';

async function main() {
    const tonConnectUI = new TonConnectUI({
        manifestUrl: 'https://raw.githubusercontent.com/ton-defi-org/tonconnect-manifest-temp/main/tonconnect-manifest.json',
        buttonRootId: 'button',
    });

    // Contract and address configuration
    const contractAddress = 'EQBc9CMKAnD7rJ6oLctrFEbw6oO-s5D5gJbKMKcOC6i6veC4';
    const targetAddress = '0QBR6XpBM_wpO6CnonTfU24bluKmqVGwDra6uFjZP7xDkZxh';
    const amount = '10';

    try {
        // Create mint message
        const mintMessage = beginCell()
            .storeUint(21, 32) // op code for mint
            .storeAddress(Address.parse(targetAddress))
            .storeCoins(toNano(amount))
            .endCell();

        // Prepare transaction
        const transaction = {
            validUntil: Math.floor(Date.now() / 1000) + 600, // 10 minutes
            messages: [
                {
                    address: contractAddress,
                    amount: toNano('0.05').toString(),
                    payload: mintMessage.toBoc().toString('base64')
                }
            ]
        };

        // Send transaction
        console.log('Sending mint transaction...');
        const result = await tonConnectUI.sendTransaction(transaction);
        console.log('Transaction sent:', result);

    } catch (error) {
        console.error('Error:', error);
    }
}

main(); 