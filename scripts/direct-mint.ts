import { TonClient, WalletContractV4, WalletContractV3R2, WalletContractV3R1, WalletContractV1R2, internal, toNano, Address, beginCell } from "@ton/ton";
import { mnemonicToWalletKey } from "@ton/crypto";
import { HighloadWalletV2 } from "@tonkite/highload-wallet-v3";
import axios from "axios";

async function main() {
    // Initialize TON client for testnet
    const client = new TonClient({
        endpoint: "https://testnet.toncenter.com/api/v2/jsonRPC",
        apiKey: "f109d0e2dee6dd013239db98dbff466c725d3c8773aaa13c17e81b488a659ad1"
    });

    // Convert mnemonic to key pair
    const mnemonic = "coral surface tongue pool film frog aim paper effort cargo age wool buffalo spin salt program enlist prepare forum aware ignore bar off wait".split(" ");
    const key = await mnemonicToWalletKey(mnemonic);
    
    // Try HighloadWalletV2 versions
    const walletVersions = [
        { workchain: 0 },     // Default HighloadWalletV2
        { workchain: -1 }     // HighloadWalletV2 negative workchain
    ];

    const wallets = [];
    for (const ver of walletVersions) {
        const wallet = {
            contract: new HighloadWalletV2({
                workchain: ver.workchain,
                publicKey: key.publicKey
            }),
            name: `HighloadV2 (${ver.workchain})`
        };
        wallets.push(wallet);
    }

    // Find the wallet that matches our target address
    const targetAddress = Address.parse("EQBR6XpBM_wpO6CnonTfU24bluKmqVGwDra6uFjZP7xDkXou");
    console.log("Target wallet address:", targetAddress.toString());

    let matchingWallet = null;
    for (const w of wallets) {
        console.log(`${w.name}:`, w.contract.address.toString());
        if (w.contract.address.equals(targetAddress)) {
            console.log("Found matching wallet!");
            matchingWallet = w.contract;
            break;
        }
    }

    if (!matchingWallet) {
        console.log("Could not find matching wallet version");
        return;
    }

    // Check wallet balance
    const balance = await client.getBalance(matchingWallet.address);
    console.log("Wallet balance:", balance.toString());
    
    if (balance < toNano("0.1")) {
        console.log("Insufficient balance. Please ensure wallet has at least 0.1 TON for gas fees");
        return;
    }

    // Set up mint parameters
    const mintTargetAddress = Address.parse("EQDZXgeX5aTypiJEYuootCjn4WEg2CvAJYxQJQ1qG6dmQCuF");
    const contractAddress = Address.parse("EQBc9CMKAnD7rJ6oLctrFEbw6oO-s5D5gJbKMKcOC6i6veC4");
    
    console.log("Mint target address:", mintTargetAddress.toString());
    console.log("Contract address:", contractAddress.toString());
    
    // Create internal message for minting
    const internalMessage = internal({
        to: contractAddress,
        value: toNano("0.05"),
        bounce: true,
        body: beginCell()
            .storeUint(21, 32) // op code for mint
            .storeAddress(mintTargetAddress)
            .storeCoins(toNano("10"))
            .endCell()
    });

    // Get the current seqno
    const walletContract = client.open(matchingWallet);
    const seqno = await walletContract.getSeqno();
    console.log("Current seqno:", seqno);
    
    // Create and sign the transfer
    const transfer = await walletContract.createTransfer({
        seqno,
        secretKey: key.secretKey,
        message: internalMessage,
        sendMode: 3
    });

    // Send mint transaction
    try {
        const response = await axios.post("https://testnet.toncenter.com/api/v2/sendBoc", {
            boc: transfer.toBoc().toString("base64")
        }, {
            headers: {
                "X-API-Key": "f109d0e2dee6dd013239db98dbff466c725d3c8773aaa13c17e81b488a659ad1"
            }
        });
        
        console.log("Mint transaction response:", response.data);
    } catch (error: any) {
        console.error("Error sending mint transaction:", error.response?.data || error);
        throw error;
    }
}

main().catch(console.error); 