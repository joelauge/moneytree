import { useState, useEffect } from 'react';
import { TonConnectUI } from '@tonconnect/ui-react';

// TON Center API helper
const IS_TESTNET = process.env.REACT_APP_TESTNET === 'true';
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

export function useTonBalance(tonConnectUI: TonConnectUI) {
    const [balance, setBalance] = useState<string>('0');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchBalance = async () => {
        if (!tonConnectUI.connected || !tonConnectUI.account?.address) {
            setBalance('0');
            return;
        }

        try {
            setIsLoading(true);
            setError(null);

            console.log('Fetching TON balance for address:', tonConnectUI.account.address);
            
            const result = await callTonCenterAPI('getAddressBalance', {
                address: tonConnectUI.account.address
            });
            
            console.log('TON balance result:', result);
            
            if (result) {
                // Convert from nanoTON to TON
                const balanceInNano = BigInt(result);
                const balanceInTon = Number(balanceInNano) / 1_000_000_000;
                const formattedBalance = balanceInTon.toFixed(4);
                
                console.log('Formatted TON balance:', formattedBalance);
                setBalance(formattedBalance);
            } else {
                throw new Error('Invalid response from TON Center API');
            }
            
        } catch (err: any) {
            console.error('Error fetching TON balance:', err);
            setError(err instanceof Error ? err.message : 'Failed to fetch balance');
            setBalance('0');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchBalance();
        
        // Set up interval to refresh balance
        const interval = setInterval(fetchBalance, 30000); // Refresh every 30 seconds
        
        return () => clearInterval(interval);
    }, [tonConnectUI.connected, tonConnectUI.account?.address]);

    return { balance, isLoading, error, refetch: fetchBalance };
} 