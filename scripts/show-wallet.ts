import { WalletContractV4, Address } from "ton";
import { mnemonicToPrivateKey, mnemonicToWalletKey } from "ton-crypto";
import * as dotenv from "dotenv";

dotenv.config();

async function showWallet() {
    // Load the wallet
    const mnemonic = process.env.WALLET_MNEMONIC;
    if (!mnemonic) {
        throw new Error("WALLET_MNEMONIC not found in .env");
    }

    console.log('Using mnemonic:', mnemonic);
    console.log('Number of words:', mnemonic.split(" ").length);

    const keyPair = await mnemonicToPrivateKey(mnemonic.split(" "));
    console.log('Public key:', keyPair.publicKey.toString('hex'));
    
    const workchain = 0;
    const wallet = WalletContractV4.create({ workchain, publicKey: keyPair.publicKey });
    
    console.log('\nWallet details:');
    console.log('Address:', wallet.address.toString());
    console.log('Workchain:', workchain);
    
    // Also try with mnemonicToWalletKey
    const walletKey = await mnemonicToWalletKey(mnemonic.split(" "));
    const walletAlt = WalletContractV4.create({ workchain, publicKey: walletKey.publicKey });
    console.log('\nAlternative derivation:');
    console.log('Address:', walletAlt.address.toString());
}

showWallet().catch(console.error); 