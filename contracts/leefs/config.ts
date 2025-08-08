import { Address } from 'ton-core';

export const LEEFS_CONFIG = {
    // Minimum amount of coins needed to convert to LEEFS
    MIN_CONVERSION_AMOUNT: 1000,
    
    // Conversion rate (1000 coins = 1 LEEF)
    CONVERSION_RATE: 0.001,
    
    // Contract addresses
    CONTRACT_ADDRESS: {
        testnet: process.env.REACT_APP_LEEFS_CONTRACT_TESTNET || '',
        mainnet: process.env.REACT_APP_LEEFS_CONTRACT_MAINNET || '',
    },
    
    // Gas limits - following TON best practices
    GAS_LIMITS: {
        MINT: '0.05',    // Complex operation
        TRANSFER: '0.03', // Standard transfer
        CONVERT: '0.05',  // Complex operation
    },
    
    // Operation codes
    OP_CODES: {
        MINT: 21,
        TRANSFER: 2,
        CONVERT_COINS: 3,
    },
} as const;

// Validation function to ensure contract address is set
export function validateContractAddress(isTestnet: boolean = true): Address {
    const address = isTestnet 
        ? LEEFS_CONFIG.CONTRACT_ADDRESS.testnet 
        : LEEFS_CONFIG.CONTRACT_ADDRESS.mainnet;
        
    if (!address) {
        throw new Error(`LEEFS contract address not set for ${isTestnet ? 'testnet' : 'mainnet'}`);
    }
    
    return Address.parse(address);
} 