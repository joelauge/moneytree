import React from 'react';
import { useTelegramNativeWallet } from '../hooks/useTelegramNativeWallet';
import { isInTelegramWebApp } from '../utils/telegramUtils';

export function TelegramWalletButton() {
  const { isConnected, address, isLoading, error, connect, disconnect } = useTelegramNativeWallet();
  const inTelegram = isInTelegramWebApp();

  if (!inTelegram) {
    return (
      <div style={{
        padding: '10px 20px',
        backgroundColor: '#4CAF50',
        color: 'white',
        borderRadius: '8px',
        fontSize: '14px',
        textAlign: 'center',
        cursor: 'pointer',
        border: 'none',
        margin: '10px 0'
      }}
      onClick={() => {
        alert('Please open this app in Telegram for wallet features!');
      }}
      >
        💰 Connect Wallet (Telegram Only)
      </div>
    );
  }

  if (isLoading) {
    return (
      <div style={{
        padding: '10px 20px',
        backgroundColor: '#FFA500',
        color: 'white',
        borderRadius: '8px',
        fontSize: '14px',
        textAlign: 'center',
        border: 'none',
        margin: '10px 0'
      }}>
        🔄 Connecting...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        padding: '10px 20px',
        backgroundColor: '#f44336',
        color: 'white',
        borderRadius: '8px',
        fontSize: '14px',
        textAlign: 'center',
        cursor: 'pointer',
        border: 'none',
        margin: '10px 0'
      }}
      onClick={connect}
      >
        ❌ {error} - Retry
      </div>
    );
  }

  if (isConnected && address) {
    return (
      <div style={{
        padding: '10px 20px',
        backgroundColor: '#2196F3',
        color: 'white',
        borderRadius: '8px',
        fontSize: '14px',
        textAlign: 'center',
        cursor: 'pointer',
        border: 'none',
        margin: '10px 0'
      }}
      onClick={disconnect}
      >
        ✅ Connected: {address.slice(0, 8)}...{address.slice(-8)}
      </div>
    );
  }

  return (
    <div style={{
      padding: '10px 20px',
      backgroundColor: '#4CAF50',
      color: 'white',
      borderRadius: '8px',
      fontSize: '14px',
      textAlign: 'center',
      cursor: 'pointer',
      border: 'none',
      margin: '10px 0'
    }}
    onClick={connect}
    >
      💰 Connect Telegram Wallet
    </div>
  );
}
