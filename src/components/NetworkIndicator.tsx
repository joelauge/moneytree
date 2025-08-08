import React from 'react';
import './NetworkIndicator.css';

interface NetworkIndicatorProps {
  network: string;
  isConnected: boolean;
  tonBalance?: string;
  walletAddress?: string;
}

export const NetworkIndicator: React.FC<NetworkIndicatorProps> = ({ 
  network, 
  isConnected,
  tonBalance,
  walletAddress
}) => {
  const isTestnet = network === 'testnet';
  
  return (
    <div className="network-indicator">
      <div className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`} />
      <div className="network-info">
        <span className={`network-name ${isTestnet ? 'testnet' : 'mainnet'}`}>
          {network.toUpperCase()}
        </span>
        {isConnected && tonBalance && (
          <span className="balance">{tonBalance} TON</span>
        )}
        {isConnected && walletAddress && (
          <span className="wallet-address" onClick={() => navigator.clipboard.writeText(walletAddress)} title="Click to copy">
            {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
          </span>
        )}
      </div>
    </div>
  );
}; 