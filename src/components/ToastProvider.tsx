import React from 'react';
import { Toaster } from 'react-hot-toast';

/**
 * Toast notification provider with custom styling
 */
export function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        // Default options for all toasts
        duration: 4000,
        style: {
          background: '#363636',
          color: '#fff',
          borderRadius: '8px',
          fontSize: '14px',
          padding: '12px 16px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        },
        // Success toast styling
        success: {
          style: {
            background: '#10b981',
            border: '1px solid #059669',
          },
          iconTheme: {
            primary: '#fff',
            secondary: '#10b981',
          },
        },
        // Error toast styling
        error: {
          style: {
            background: '#ef4444',
            border: '1px solid #dc2626',
          },
          iconTheme: {
            primary: '#fff',
            secondary: '#ef4444',
          },
        },
        // Loading toast styling
        loading: {
          style: {
            background: '#3b82f6',
            border: '1px solid #2563eb',
          },
          iconTheme: {
            primary: '#fff',
            secondary: '#3b82f6',
          },
        },
      }}
    />
  );
}

/**
 * Custom toast functions for consistent messaging
 */
export const toastMessages = {
  success: {
    walletConnected: 'Wallet connected successfully!',
    transactionSent: 'Transaction sent successfully!',
    coinsConverted: 'Coins converted to LEEFS successfully!',
    settingsSaved: 'Settings saved successfully!',
    treeUpgraded: 'Tree upgraded successfully!',
  },
  error: {
    walletConnectionFailed: 'Failed to connect wallet. Please try again.',
    transactionFailed: 'Transaction failed. Please try again.',
    conversionFailed: 'Failed to convert coins. Please try again.',
    networkError: 'Network error. Please check your connection.',
    insufficientBalance: 'Insufficient balance for this transaction.',
    userRejected: 'Transaction was cancelled by user.',
  },
  info: {
    connectingWallet: 'Connecting to wallet...',
    sendingTransaction: 'Sending transaction...',
    convertingCoins: 'Converting coins to LEEFS...',
    loadingData: 'Loading data...',
  },
};
