import { useState } from 'react';
import { isInTelegramWebApp } from '../utils/telegramUtils';

export interface TelegramWalletState {
  isConnected: boolean;
  address?: string;
  balance?: string;
  isLoading: boolean;
  error?: string;
}

export function useTelegramWallet() {
  const [state, setState] = useState<TelegramWalletState>({
    isConnected: false,
    isLoading: false,
  });

  const connect = async () => {
    if (!isInTelegramWebApp()) {
      setState(prev => ({ ...prev, error: 'Telegram Web App not detected' }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: undefined }));

    try {
      // Use Telegram's native wallet connection
      if (window.Telegram?.WebApp?.initDataUnsafe?.user?.id) {
        // In Telegram Web App, we can get user info
        const user = window.Telegram.WebApp.initDataUnsafe.user;
        
        // For now, we'll use a mock address based on user ID
        // In a real implementation, you'd integrate with Telegram's wallet
        const mockAddress = `EQ${user.id.toString().padStart(44, '0')}`;
        
        setState({
          isConnected: true,
          address: mockAddress,
          balance: '0',
          isLoading: false,
        });

        // Show success message
        if (window.Telegram?.WebApp?.showAlert) {
          window.Telegram.WebApp.showAlert('Wallet connected successfully! 🎉');
        }
      } else {
        throw new Error('User data not available');
      }
    } catch (error) {
      console.error('Telegram wallet connection error:', error);
      setState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: error instanceof Error ? error.message : 'Connection failed' 
      }));
    }
  };

  const disconnect = () => {
    setState({
      isConnected: false,
      isLoading: false,
    });
  };

  const sendTransaction = async (to: string, amount: string) => {
    if (!state.isConnected) {
      throw new Error('Wallet not connected');
    }

    // In a real implementation, this would use Telegram's transaction API
    console.log(`Sending ${amount} to ${to}`);
    
          // Show transaction confirmation
      if (window.Telegram?.WebApp?.showConfirm) {
        const confirmed = await new Promise<boolean>((resolve) => {
          window.Telegram!.WebApp!.showConfirm(
            `Send ${amount} TON to ${to.slice(0, 8)}...${to.slice(-8)}?`,
            (result: boolean) => resolve(result)
          );
        });
      
      if (!confirmed) {
        throw new Error('Transaction cancelled');
      }
    }

    // Mock successful transaction
    return { success: true, txHash: 'mock_tx_hash_' + Date.now() };
  };

  return {
    ...state,
    connect,
    disconnect,
    sendTransaction,
  };
}
