import { TonClient, Address, toNano, beginCell } from 'ton';
import { mnemonicToWalletKey } from 'ton-crypto';
import { WalletContractV4 } from 'ton';

// Configuration
const CONTRACT_ADDRESS = 'EQBc9CMKAnD7rJ6oLctrFEbw6oO-s5D5gJbKMKcOC6i6veC4';
const TARGET_ADDRESS = '0QBR6XpBM_wpO6CnonTfU24bluKmqVGwDra6uFjZP7xDkZxh';
const AMOUNT = '10';

async function main() {
    // Initialize TON client
    const client = new TonClient({
        endpoint: 'https://testnet.toncenter.com/api/v2/jsonRPC',
        apiKey: process.env.TON_API_KEY,
    });

    try {
        if (!process.env.WALLET_MNEMONIC) {
            throw new Error('WALLET_MNEMONIC not found in environment');
        }

        // Convert mnemonic to key pair
        const mnemonicArray = process.env.WALLET_MNEMONIC.split(' ');
        const keyPair = await mnemonicToWalletKey(mnemonicArray);

        // Initialize wallet
        const wallet = WalletContractV4.create({ 
            publicKey: keyPair.publicKey,
            workchain: 0 
        });

        // Create mint message
        const mintMessage = beginCell()
            .storeUint(1, 32) // op code for mint
            .storeAddress(Address.parse(TARGET_ADDRESS))
            .storeCoins(toNano(AMOUNT))
            .endCell();

        // Create external message
        const seqno = await wallet.getSeqno(client);
        const transfer = wallet.createTransfer({
            secretKey: keyPair.secretKey,
            seqno: seqno,
            messages: [
                {
                    amount: toNano('0.05'),
                    dest: Address.parse(CONTRACT_ADDRESS),
                    payload: mintMessage,
                }
            ],
            sendMode: 3,
        });

        // Send transaction
        console.log('Sending mint transaction...');
        await client.sendExternalMessage(wallet, transfer);
        console.log('Transaction sent successfully');

    } catch (error) {
        console.error('Error:', error);
    }
}

main(); 