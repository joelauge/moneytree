import React, { useEffect, useState } from 'react';
import { TonConnectUIProvider, THEME } from '@tonconnect/ui-react';
import WebApp from '@twa-dev/sdk';

interface TonConnectWrapperProps {
  children: React.ReactNode;
  manifestUrl: string;
}

export function TonConnectWrapper({ children, manifestUrl }: TonConnectWrapperProps) {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      console.log('TonConnectWrapper: Initializing...');
      console.log('TonConnectWrapper: Manifest URL:', manifestUrl);
      
      // Initialize Telegram WebApp
      WebApp.ready();
      WebApp.setHeaderColor('#000000');
      WebApp.expand();
      
      console.log('TonConnectWrapper: Telegram WebApp initialized');
      
      // Wait a bit to ensure DOM is ready
      const timer = setTimeout(() => {
        console.log('TonConnectWrapper: Setting ready state');
        setIsReady(true);
      }, 100);

      return () => clearTimeout(timer);
    } catch (err) {
      console.error('TonConnectWrapper: Error during initialization:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  }, [manifestUrl]);

  if (error) {
    return (
      <div style={{ 
        padding: '20px', 
        color: 'red', 
        backgroundColor: '#f0f0f0',
        fontFamily: 'monospace',
        fontSize: '14px'
      }}>
        <h3>TON Connect Initialization Error:</h3>
        <p>{error}</p>
        <p>Manifest URL: {manifestUrl}</p>
        <button onClick={() => window.location.reload()}>Reload Page</button>
      </div>
    );
  }

  if (!isReady) {
    return (
      <div style={{ 
        padding: '20px', 
        textAlign: 'center',
        fontFamily: 'monospace'
      }}>
        <p>Initializing TON Connect...</p>
        <p>Manifest: {manifestUrl}</p>
      </div>
    );
  }

  console.log('TonConnectWrapper: Rendering TonConnectUIProvider');

  try {
    return (
      <TonConnectUIProvider 
        manifestUrl={manifestUrl}
        uiPreferences={{
          theme: THEME.DARK,
          borderRadius: 's',
        }}
        actionsConfiguration={{
          modals: ['error'],
          skipRedirectToWallet: "ios",
          returnStrategy: "back"
        }}
      >
        {children}
      </TonConnectUIProvider>
    );
  } catch (err) {
    console.error('TonConnectWrapper: Error rendering TonConnectUIProvider:', err);
    return (
      <div style={{ 
        padding: '20px', 
        color: 'red', 
        backgroundColor: '#f0f0f0',
        fontFamily: 'monospace',
        fontSize: '14px'
      }}>
        <h3>TON Connect UI Provider Error:</h3>
        <p>{err instanceof Error ? err.message : 'Unknown error'}</p>
        <p>Manifest URL: {manifestUrl}</p>
        <button onClick={() => window.location.reload()}>Reload Page</button>
      </div>
    );
  }
} 