import { TonConnectUI } from '@tonconnect/ui-react';
import { Address, toNano, beginCell } from 'ton-core';

// Network configuration
const IS_TESTNET = process.env.REACT_APP_TESTNET === 'true';
const NETWORK_TYPE = IS_TESTNET ? 'testnet' : 'mainnet';
// Get contract address with robust fallback
const getContractAddress = () => {
    if (IS_TESTNET) {
        return process.env.REACT_APP_LEEFS_CONTRACT_TESTNET || 'EQBc9CMKAnD7rJ6oLctrFEbw6oO-s5D5gJbKMKcOC6i6veC4';
    } else {
        return process.env.REACT_APP_LEEFS_CONTRACT_MAINNET || 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
    }
};

const LEEFS_CONTRACT_ADDRESS = getContractAddress();

// Debug logging for environment variables
console.log('LeefsService Environment Debug:', {
    IS_TESTNET,
    NETWORK_TYPE,
    REACT_APP_TESTNET: process.env.REACT_APP_TESTNET,
    REACT_APP_LEEFS_CONTRACT_TESTNET: process.env.REACT_APP_LEEFS_CONTRACT_TESTNET,
    REACT_APP_LEEFS_CONTRACT_MAINNET: process.env.REACT_APP_LEEFS_CONTRACT_MAINNET,
    LEEFS_CONTRACT_ADDRESS
});

// TON Center API helper
const TON_CENTER_API = IS_TESTNET 
    ? 'https://testnet.toncenter.com/api/v2'
    : 'https://toncenter.com/api/v2';

const TON_API_KEY = process.env.REACT_APP_TON_API_KEY;

async function callTonCenterAPI(method: string, params: any = {}) {
    const url = `${TON_CENTER_API}/${method}`;
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(TON_API_KEY && { 'X-API-Key': TON_API_KEY })
        },
        body: JSON.stringify({
            id: Date.now(),
            jsonrpc: '2.0',
            method,
            params
        })
    });
    
    if (!response.ok) {
        throw new Error(`TON Center API error: ${response.status}`);
    }
    
    const data = await response.json();
    if (!data.ok && data.error) {
        throw new Error(`TON Center API error: ${data.error}`);
    }
    
    return data.result;
}

export class LeefsService {
    private tonConnectUI: TonConnectUI;
    public network: string;
    private contractAddress: Address;

    constructor(tonConnectUI: TonConnectUI) {
        this.tonConnectUI = tonConnectUI;
        this.network = NETWORK_TYPE;
        
        try {
            if (!LEEFS_CONTRACT_ADDRESS || LEEFS_CONTRACT_ADDRESS === '') {
                throw new Error('Contract address is empty');
            }
            // Use Address.parse() for user-friendly format (EQ...) instead of Address.parseRaw()
            this.contractAddress = Address.parse(LEEFS_CONTRACT_ADDRESS);
            console.log('Contract address validated:', this.contractAddress.toString());
        } catch (error) {
            console.error('Invalid contract address:', error);
            console.error('Contract address value:', LEEFS_CONTRACT_ADDRESS);
            console.error('Environment variables:', {
                IS_TESTNET,
                REACT_APP_LEEFS_CONTRACT_TESTNET: process.env.REACT_APP_LEEFS_CONTRACT_TESTNET,
                REACT_APP_LEEFS_CONTRACT_MAINNET: process.env.REACT_APP_LEEFS_CONTRACT_MAINNET
            });
            // Use a valid fallback address with Address.parse()
            this.contractAddress = Address.parse('EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c');
            console.log('Using fallback contract address:', this.contractAddress.toString());
        }
        
        console.log('LeefsService initialized with TonConnectUI');
    }

    async getBalance(userAddress: string): Promise<string> {
        try {
            console.log('Getting balance for user:', userAddress);
            
            const result = await callTonCenterAPI('runGetMethod', {
                address: this.contractAddress.toString(),
                method: 'get_balance',
                stack: [
                    ['tvm.Slice', userAddress]
                ]
            });
            
            console.log('Balance result:', result);
            
            if (result && result.stack && result.stack.length > 0) {
                return result.stack[0][1];
            }
            
            return '0';
        } catch (error) {
            console.error('Error getting balance:', error);
            throw error;
        }
    }

    async isOwner(userAddress: string): Promise<boolean> {
        try {
            console.log('Checking if user is owner:', userAddress);
            
            const result = await callTonCenterAPI('runGetMethod', {
                address: this.contractAddress.toString(),
                method: 'is_owner',
                stack: [
                    ['tvm.Slice', userAddress]
                ]
            });
            
            console.log('Owner check result:', result);
            
            if (result && result.stack && result.stack.length > 0) {
                return result.stack[0][1] === -1; // TON boolean true
            }
            
            return false;
        } catch (error) {
            console.error('Error checking ownership:', error);
            throw error;
        }
    }

    async mintInitialTokens(userAddress: string, amount: bigint): Promise<string> {
        try {
            console.log('Minting initial tokens for user:', userAddress, 'amount:', amount.toString());
            
            // Create the transaction payload
            const payload = beginCell()
                .storeUint(0x18, 6) // op code for mint
                .storeAddress(Address.parse(userAddress))
                .storeUint(amount, 64)
                .endCell();
            
            // Send transaction via TON Connect
            const transaction = {
                validUntil: Math.floor(Date.now() / 1000) + 60, // 60 seconds
                messages: [
                    {
                        address: this.contractAddress.toString(),
                        amount: toNano('0.05').toString(), // Gas fee
                        payload: payload.toBoc().toString('base64')
                    }
                ]
            };
            
            console.log('Sending transaction:', transaction);
            
            const result = await this.tonConnectUI.sendTransaction(transaction);
            console.log('Transaction result:', result);
            
            return result.boc;
        } catch (error) {
            console.error('Error minting tokens:', error);
            throw error;
        }
    }

    async transferTokens(fromAddress: string, toAddress: string, amount: number): Promise<string> {
        try {
            console.log('Transferring tokens from:', fromAddress, 'to:', toAddress, 'amount:', amount);
            
            // Create the transaction payload
            const payload = beginCell()
                .storeUint(0x18, 6) // op code for transfer
                .storeAddress(Address.parse(toAddress))
                .storeUint(amount, 64)
                .endCell();
            
            // Send transaction via TON Connect
            const transaction = {
                validUntil: Math.floor(Date.now() / 1000) + 60, // 60 seconds
                messages: [
                    {
                        address: this.contractAddress.toString(),
                        amount: toNano('0.05').toString(), // Gas fee
                        payload: payload.toBoc().toString('base64')
                    }
                ]
            };
            
            console.log('Sending transfer transaction:', transaction);
            
            const result = await this.tonConnectUI.sendTransaction(transaction);
            console.log('Transfer result:', result);
            
            return result.boc;
        } catch (error) {
            console.error('Error transferring tokens:', error);
            throw error;
        }
    }

    async burnTokens(userAddress: string, amount: number): Promise<string> {
        try {
            console.log('Burning tokens for user:', userAddress, 'amount:', amount);
            
            // Create the transaction payload
            const payload = beginCell()
                .storeUint(0x18, 6) // op code for burn
                .storeUint(amount, 64)
                .endCell();
            
            // Send transaction via TON Connect
            const transaction = {
                validUntil: Math.floor(Date.now() / 1000) + 60, // 60 seconds
                messages: [
                    {
                        address: this.contractAddress.toString(),
                        amount: toNano('0.05').toString(), // Gas fee
                        payload: payload.toBoc().toString('base64')
                    }
                ]
            };
            
            console.log('Sending burn transaction:', transaction);
            
            const result = await this.tonConnectUI.sendTransaction(transaction);
            console.log('Burn result:', result);
            
            return result.boc;
        } catch (error) {
            console.error('Error burning tokens:', error);
            throw error;
        }
    }

    async convertCoinsToLeefs(coins: number): Promise<boolean> {
        try {
            console.log('Converting coins to LEEFS:', coins);
            
            if (!this.tonConnectUI.connected || !this.tonConnectUI.account?.address) {
                throw new Error('Wallet not connected');
            }
            
            // Convert decimal coins to integer (multiply by 1000 to preserve 3 decimal places)
            const coinsAsInteger = Math.floor(coins * 1000);
            
            // Create the transaction payload for coin conversion
            const payload = beginCell()
                .storeUint(0x18, 6) // op code for convert_coins
                .storeAddress(Address.parse(this.tonConnectUI.account.address))
                .storeUint(coinsAsInteger, 64)
                .endCell();
            
            // Send transaction via TON Connect
            const transaction = {
                validUntil: Math.floor(Date.now() / 1000) + 60, // 60 seconds
                messages: [
                    {
                        address: this.contractAddress.toString(),
                        amount: toNano('0.05').toString(), // Gas fee
                        payload: payload.toBoc().toString('base64')
                    }
                ]
            };
            
            console.log('Sending coin conversion transaction:', transaction);
            
            const result = await this.tonConnectUI.sendTransaction(transaction);
            console.log('Coin conversion result:', result);
            
            return !!result.boc;
        } catch (error) {
            console.error('Error converting coins to LEEFS:', error);
            throw error;
        }
    }
} 