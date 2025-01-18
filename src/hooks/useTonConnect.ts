import { useTonConnectUI } from '@tonconnect/ui-react';
import { useEffect, useState } from 'react';
import { CHAIN } from '@tonconnect/protocol';

export function useTonConnect() {
  const [tonConnectUI] = useTonConnectUI();
  const [connected, setConnected] = useState(false);
  const [wallet, setWallet] = useState<string | null>(null);

  useEffect(() => {
    const checkConnection = async () => {
      try {
        const wallets = await tonConnectUI.getWallets();
        const isConnected = wallets.length > 0;
        
        if (isConnected) {
          setConnected(true);
          const connectedWallet = await tonConnectUI.wallet;
          if (connectedWallet) {
            setWallet(connectedWallet.account.address);
          }
        } else {
          setConnected(false);
          setWallet(null);
        }
      } catch (error) {
        console.error('Error checking wallet connection:', error);
        setConnected(false);
        setWallet(null);
      }
    };

    checkConnection();
    const unsubscribe = tonConnectUI.onStatusChange(checkConnection);

    return () => {
      // Cleanup
      unsubscribe();
    };
  }, [tonConnectUI]);

  return {
    connected,
    wallet,
    tonConnectUI,
  };
} 