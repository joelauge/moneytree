import { Address, beginCell, toNano } from 'ton-core';
import { TonClient4 } from 'ton';
import { mnemonicToWalletKey } from "ton-crypto";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

async function main() {
    // Initialize TON client for testnet
    const client = new TonClient4({
        endpoint: "https://testnet.toncenter.com/api/v2/jsonRPC",
        apiKey: process.env.REACT_APP_TON_API_KEY,
    });

    // Contract and address configuration
    const contractAddress = Address.parse("EQBc9CMKAnD7rJ6oLctrFEbw6oO-s5D5gJbKMKcOC6i6veC4");
    const ownerAddress = Address.parse("0QDZXgeX5aTypiJEYuootCjn4WEg2CvAJYxQJQ1qG6dmQM3K");
    const targetAddress = Address.parse("0QBR6XpBM_wpO6CnonTfU24bluKmqVGwDra6uFjZP7xDkZxh");
    
    console.log("Contract address:", contractAddress.toString());
    console.log("Owner address:", ownerAddress.toString());
    console.log("Target address:", targetAddress.toString());

    try {
        // Create mint message
        const mintMessage = beginCell()
            .storeUint(21, 32) // op code for mint
            .storeAddress(targetAddress)
            .storeCoins(toNano("10"))
            .endCell();

        if (!process.env.WALLET_MNEMONIC) {
            throw new Error("WALLET_MNEMONIC not found in .env file");
        }

        // Convert mnemonic to key pair
        const mnemonic = process.env.WALLET_MNEMONIC.split(" ");
        const key = await mnemonicToWalletKey(mnemonic);
        
        // Create and send the transaction
        const wallet = client.open(ownerAddress);
        const seqno = await wallet.getSeqno();
        
        const transfer = await wallet.createTransfer({
            seqno,
            secretKey: key.secretKey,
            messages: [{
                to: contractAddress,
                value: toNano("0.05"),
                bounce: true,
                body: mintMessage
            }],
            sendMode: 3
        });

        await client.sendFile(transfer);
        console.log("Mint transaction sent successfully!");
        
    } catch (error) {
        console.error("Error:", error);
    }
}

main(); 