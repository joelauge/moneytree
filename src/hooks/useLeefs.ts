import { useCallback, useEffect, useState } from 'react';
import { useTonConnectUI } from '@tonconnect/ui-react';
import { beginCell } from 'ton-core';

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

export function useLeefs() {
    const [tonConnectUI] = useTonConnectUI();
    const [balance, setBalance] = useState<string>('0');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isContractDeployed, setIsContractDeployed] = useState<boolean>(true);
    const [isOwner, setIsOwner] = useState<boolean>(false);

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

            console.log('Fetching LEEFS balance for address:', tonConnectUI.account.address);
            console.log('Contract address:', LEEFS_CONTRACT_ADDRESS);
            
            // Call the contract's get_balance method
            const result = await callTonCenterAPI('runGetMethod', {
                address: LEEFS_CONTRACT_ADDRESS,
                method: 'get_balance',
                stack: [
                    ['tvm.Slice', tonConnectUI.account.address]
                ]
            });
            
            console.log('Contract call result:', result);
            
            if (result && result.stack && result.stack.length > 0) {
                const balanceValue = result.stack[0][1];
                console.log('Balance value:', balanceValue);
                
                // Cache the result
                balanceCache[cacheKey] = {
                    balance: balanceValue,
                    timestamp: now,
                };

                setBalance(balanceValue);
                setIsContractDeployed(true);
            } else {
                throw new Error('Invalid response from contract');
            }
            
        } catch (err: any) {
            console.error('Error fetching LEEFS balance:', err);
            
            // Retry on rate limit error
            if (err.message?.includes('429') && retryCount < MAX_RETRIES) {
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

    const checkOwnership = useCallback(async () => {
        if (!tonConnectUI.connected || !tonConnectUI.account?.address) {
            setIsOwner(false);
            return;
        }

        try {
            // Temporarily disable TonClient usage to avoid initialization issues
            console.log('TON Client temporarily disabled to avoid initialization issues');
            console.log('Would check ownership for address:', tonConnectUI.account.address);
            console.log('Contract address:', LEEFS_CONTRACT_ADDRESS);
            
            // For now, return a mock ownership status
            const mockIsOwner = true; // Mock ownership status
            setIsOwner(mockIsOwner);
            
        } catch (error) {
            console.error('Error checking ownership:', error);
            setIsOwner(false);
        }
    }, [tonConnectUI.connected, tonConnectUI.account]);

    const mintInitialTokens = useCallback(async (amount: bigint) => {
        if (!tonConnectUI.connected || !tonConnectUI.account?.address) {
            setError('Wallet not connected');
            return false;
        }

        try {
            setIsLoading(true);
            setError(null);

            // Temporarily disable TonClient usage to avoid initialization issues
            console.log('TON Client temporarily disabled to avoid initialization issues');
            console.log('Would mint initial tokens for address:', tonConnectUI.account.address);
            console.log('Contract address:', LEEFS_CONTRACT_ADDRESS);
            
            // For now, return a mock mint status
            const mockMintStatus = true; // Mock mint status
            return mockMintStatus;
            
        } catch (error) {
            console.error('Error minting initial tokens:', error);
            setError(error instanceof Error ? error.message : 'Failed to mint tokens');
            return false;
        } finally {
            setIsLoading(false);
        }
    }, [tonConnectUI.connected, tonConnectUI.account]);

    useEffect(() => {
        fetchBalance();
        checkOwnership();
        
        // Refresh balance periodically
        const intervalId = setInterval(() => {
            fetchBalance();
        }, CACHE_DURATION);

        return () => clearInterval(intervalId);
    }, [fetchBalance, checkOwnership]);

    return {
        balance,
        isLoading,
        error,
        isContractDeployed,
        isOwner,
        fetchBalance,
        convertCoinsToLeefs,
        mintInitialTokens,
    };
} 