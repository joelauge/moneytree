import { getHttpEndpoint } from "@orbs-network/ton-access";
import { mnemonicToWalletKey } from "ton-crypto";
import { Address, toNano, fromNano, beginCell } from "ton-core";
import { TonClient, WalletContractV4 } from "ton";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

async function main() {
    // Initialize TON client
    const endpoint = await getHttpEndpoint({ network: "testnet" });
    const client = new TonClient({ endpoint });

    // Contract address from environment
    const contractAddress = Address.parse(process.env.REACT_APP_LEEFS_CONTRACT_ADDRESS!);
    console.log("Contract address:", contractAddress.toString());
    
    // Target wallet address (where to mint tokens)
    const targetAddress = "0QDZXgeX5aTypiJEYuootCjn4WEg2CvAJYxQJQ1qG6dmQM3K";
    console.log("Target address:", targetAddress);

    try {
        // Get current balance
        const { stack } = await client.callGetMethod(contractAddress, "get_wallet_balance", [
            { type: "slice", cell: beginCell().storeAddress(Address.parse(targetAddress)).endCell() }
        ]);
        
        const currentBalance = fromNano(stack.readBigNumber());
        console.log("Current balance:", currentBalance, "LEEFS");

        // Convert mnemonic to key pair
        const mnemonic = process.env.WALLET_MNEMONIC!.split(" ");
        const key = await mnemonicToWalletKey(mnemonic);
        const wallet = WalletContractV4.create({ publicKey: key.publicKey, workchain: 0 });
        const contract = client.open(wallet);
        console.log("Owner wallet address:", wallet.address.toString());

        // Mint tokens
        console.log("\nMinting tokens...");
        const mintAmount = toNano("10"); // 10 LEEFS
        await contract.sendTransfer({
            secretKey: key.secretKey,
            messages: [{
                amount: toNano("0.05"),
                dest: contractAddress,
                body: beginCell()
                    .storeUint(1, 32) // op: mint
                    .storeAddress(Address.parse(targetAddress))
                    .storeUint(mintAmount, 64)
                    .endCell(),
            }],
        });

        console.log("Waiting for transaction to complete...");
        await new Promise(resolve => setTimeout(resolve, 5000));

        // Get new balance
        const { stack: newStack } = await client.callGetMethod(contractAddress, "get_wallet_balance", [
            { type: "slice", cell: beginCell().storeAddress(Address.parse(targetAddress)).endCell() }
        ]);
        
        const newBalance = fromNano(newStack.readBigNumber());
        console.log("\nNew balance:", newBalance, "LEEFS");
        console.log("Tokens minted successfully!");
    } catch (error) {
        console.error("Error:", error);
    }
}

main().catch(console.error); 