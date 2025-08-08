import { useTonConnectUI } from '@tonconnect/ui-react';
import { useEffect, useState } from 'react';

export function useTonConnect() {
  const [tonConnectUI] = useTonConnectUI();
  const [connected, setConnected] = useState(false);
  const [wallet, setWallet] = useState<string | null>(null);

  useEffect(() => {
    const checkConnection = async () => {
      try {
        console.log('Checking TonConnect connection state...');
        const wallets = await tonConnectUI.getWallets();
        const isConnected = wallets.length > 0;
        console.log('Available wallets:', wallets.map(w => w.name).join(', '));
        console.log('Wallet connection status:', isConnected ? 'Connected' : 'Disconnected');
        
        if (isConnected) {
          setConnected(true);
          const connectedWallet = await tonConnectUI.wallet;
          if (connectedWallet) {
            console.log('Connected wallet details:', {
              name: connectedWallet.device.appName,
              network: connectedWallet.account.chain,
              address: connectedWallet.account.address
            });
            setWallet(connectedWallet.account.address);
          } else {
            console.log('No wallet details available despite connected state');
            setConnected(false);
            setWallet(null);
          }
        } else {
          console.log('No connected wallets found');
          setConnected(false);
          setWallet(null);
        }
      } catch (error) {
        console.error('Error checking wallet connection:', error);
        setConnected(false);
        setWallet(null);
      }
    };

    // Check connection immediately
    checkConnection();
    
    // Set up connection status listener
    console.log('Setting up TonConnect status change listener');
    const unsubscribe = tonConnectUI.onStatusChange(async (wallet) => {
      console.log('Wallet status changed:', wallet ? 'Connected' : 'Disconnected');
      if (wallet) {
        console.log('New wallet connection:', {
          name: wallet.device.appName,
          network: wallet.account.chain,
          address: wallet.account.address
        });
      }
      checkConnection();
    });

    return () => {
      console.log('Cleaning up TonConnect listeners');
      unsubscribe();
    };
  }, [tonConnectUI]);

  return {
    connected,
    wallet,
    tonConnectUI,
  };
} 