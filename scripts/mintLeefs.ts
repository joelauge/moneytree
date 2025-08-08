import { Address, toNano, beginCell } from 'ton-core';
import { NetworkProvider } from '@ton-community/blueprint';

export async function run(provider: NetworkProvider, args: string[]) {
    const [toAddress, amount] = args;

    if (!toAddress || !amount) {
        console.error('Usage: blueprint run mintLeefs <toAddress> <amount>');
        process.exit(1);
    }

    // Parse target address
    let targetAddress: Address;
    try {
        // Convert raw address to friendly format
        const rawAddr = toAddress.startsWith('0:') ? toAddress : '0:' + toAddress.substring(2);
        targetAddress = Address.parse(rawAddr);
        console.log('Parsed target address:', targetAddress.toString());
    } catch (error) {
        console.error('Invalid target address');
        process.exit(1);
    }

    // Parse amount
    const mintAmount = toNano(amount);

    // Get the deployed contract
    const contractAddress = Address.parse('EQBc9CMKAnD7rJ6oLctrFEbw6oO-s5D5gJbKMKcOC6i6veC4');
    
    console.log('Contract address:', contractAddress.toString());
    console.log('Target address:', targetAddress.toString());
    console.log('Amount to mint:', amount, 'LEEFS');

    try {
        // Create mint message
        const mintMessage = beginCell()
            .storeUint(21, 32) // op code for mint
            .storeAddress(targetAddress)
            .storeCoins(mintAmount)
            .endCell();

        // Get sender
        const sender = provider.sender();
        if (!sender.address) {
            throw new Error('No sender address available');
        }
        console.log('Sender address:', sender.address.toString());

        // Send the transaction
        const contract = provider.provider(contractAddress);
        await contract.internal(sender, {
            value: toNano('0.05'),
            body: mintMessage,
            bounce: true
        });

        console.log('Minting transaction sent! Please approve it in your wallet.');
        
        // Wait for the transaction to process
        console.log('Waiting for transaction to process...');
        await new Promise(resolve => setTimeout(resolve, 15000));
        
        console.log('Transaction sent. Check your wallet for the new balance.');
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
} 