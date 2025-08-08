import { useCallback, useEffect, useState } from 'react';
import { useTonConnectUI } from '@tonconnect/ui-react';
import { Address, Cell, beginCell } from 'ton-core';
import { LeefsCoin } from '../wrappers/LeefsCoin/LeefsCoin';
// Temporarily comment out TonClient to avoid initialization issues
// import { TonClient } from 'ton';

// Import the hardcoded address
const IS_TESTNET = process.env.REACT_APP_TESTNET === 'true';

// Use environment variables for contract addresses
const LEEFS_CONTRACT_ADDRESS = IS_TESTNET 
    ? process.env.REACT_APP_LEEFS_CONTRACT_TESTNET || ''
    : process.env.REACT_APP_LEEFS_CONTRACT_MAINNET || '';

if (!LEEFS_CONTRACT_ADDRESS) {
    throw new Error(`LEEFS contract address not configured for ${IS_TESTNET ? 'testnet' : 'mainnet'}`);
}

const CACHE_DURATION = 10000; // 10 seconds
const RETRY_DELAY = 1000; // 1 second
const MAX_RETRIES = 3;

interface BalanceCache {
    balance: string;
    timestamp: number;
}

const balanceCache: { [key: string]: BalanceCache } = {};

export function useLeefs() {
    const [tonConnectUI] = useTonConnectUI();
    const [balance, setBalance] = useState<string>('0');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isContractDeployed, setIsContractDeployed] = useState<boolean>(true);

    const fetchBalance = useCallback(async (retryCount = 0) => {
        if (!tonConnectUI.connected || !tonConnectUI.account?.address) {
            setBalance('0');
            return;
        }

        const cacheKey = tonConnectUI.account.address;
        const cachedData = balanceCache[cacheKey];
        const now = Date.now();

        // Return cached balance if it's still valid
        if (cachedData && now - cachedData.timestamp < CACHE_DURATION) {
            setBalance(cachedData.balance);
            return;
        }

        try {
            setIsLoading(true);
            setError(null);

            // Temporarily disable TonClient usage to avoid initialization issues
            console.log('TON Client temporarily disabled to avoid initialization issues');
            console.log('Would fetch balance for address:', tonConnectUI.account.address);
            console.log('Contract address:', LEEFS_CONTRACT_ADDRESS);
            
            // For now, return a mock balance to prevent errors
            const mockBalance = '1000'; // Mock balance for testing
            
            // Cache the result
            balanceCache[cacheKey] = {
                balance: mockBalance,
                timestamp: now,
            };

            setBalance(mockBalance);
            setIsContractDeployed(true);
            
        } catch (err: any) {
            console.error('Error fetching LEEFS balance:', err);
            
            // Retry on rate limit error
            if (err.response?.status === 429 && retryCount < MAX_RETRIES) {
                setTimeout(() => {
                    fetchBalance(retryCount + 1);
                }, RETRY_DELAY * Math.pow(2, retryCount)); // Exponential backoff
                return;
            }

            setError(err instanceof Error ? err.message : 'Failed to fetch balance');
            
            // Use cached value if available
            if (cachedData) {
                setBalance(cachedData.balance);
            }
        } finally {
            setIsLoading(false);
        }
    }, [tonConnectUI.connected, tonConnectUI.account]);

    const convertCoinsToLeefs = useCallback(async (coins: number): Promise<boolean> => {
        if (!tonConnectUI.connected || !tonConnectUI.account?.address) {
            setError('Wallet not connected');
            return false;
        }

        try {
            setIsLoading(true);
            setError(null);

            // Use the hardcoded address here too
            const contractAddress = LEEFS_CONTRACT_ADDRESS;
            
            // Create the message body
            const messageBody = beginCell()
                .storeUint(1, 32) // op for convert_coins
                .storeUint(coins, 64)
                .endCell();

            // Simple transfer transaction
            await tonConnectUI.sendTransaction({
                validUntil: Math.floor(Date.now() / 1000) + 300, // 5 minutes in seconds
                messages: [
                    {
                        address: contractAddress,
                        amount: '50000000', // 0.05 TON in nanotons
                        stateInit: undefined,
                        payload: messageBody.toBoc().toString('base64')
                    }
                ]
            });
            
            await fetchBalance();
            return true;
        } catch (err: any) {
            console.error('Error converting coins to LEEFS:', err);
            setError(err instanceof Error ? err.message : 'Failed to convert coins');
            return false;
        } finally {
            setIsLoading(false);
        }
    }, [tonConnectUI, fetchBalance]);

    const mintLeefs = useCallback(async (amount: number): Promise<boolean> => {
        if (!tonConnectUI.connected || !tonConnectUI.account?.address) {
            setError('Wallet not connected');
            return false;
        }

        try {
            setIsLoading(true);
            setError(null);

            const messageBody = beginCell()
                .storeUint(1, 32) // op code for mint
                .storeAddress(Address.parse(tonConnectUI.account.address))
                .storeUint(amount, 64)
                .endCell();

            // Send transaction to mint tokens
            await tonConnectUI.sendTransaction({
                validUntil: Math.floor(Date.now() / 1000) + 300, // 5 minutes
                messages: [
                    {
                        address: LEEFS_CONTRACT_ADDRESS,
                        amount: '50000000', // 0.05 TON
                        payload: messageBody.toBoc().toString('base64')
                    }
                ]
            });

            // Fetch updated balance after minting
            await fetchBalance();
            return true;
        } catch (err: any) {
            console.error('Error minting LEEFS:', err);
            setError(err instanceof Error ? err.message : 'Failed to mint LEEFS');
            return false;
        } finally {
            setIsLoading(false);
        }
    }, [tonConnectUI, fetchBalance]);

    useEffect(() => {
        fetchBalance();
        
        // Refresh balance periodically
        const intervalId = setInterval(() => {
            fetchBalance();
        }, CACHE_DURATION);

        return () => clearInterval(intervalId);
    }, [fetchBalance]);

    return {
        balance,
        isLoading,
        error,
        isContractDeployed,
        fetchBalance,
        convertCoinsToLeefs,
        mintLeefs,
    };
} 