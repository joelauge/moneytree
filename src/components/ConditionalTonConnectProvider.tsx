import React from 'react';
import { TonConnectUIProvider, THEME } from '@tonconnect/ui-react';
import { isInTelegramWebApp } from '../utils/telegramUtils';

interface ConditionalTonConnectProviderProps {
  children: React.ReactNode;
  manifestUrl: string;
}

export function ConditionalTonConnectProvider({ children, manifestUrl }: ConditionalTonConnectProviderProps) {
  const inTelegram = isInTelegramWebApp();
  
  if (inTelegram) {
    // In Telegram Web App, render children without TonConnect provider
    console.log('ConditionalTonConnectProvider: Skipping TonConnect in Telegram Web App');
    return <>{children}</>;
  }
  
  // In regular browsers, render with TonConnect provider
  console.log('ConditionalTonConnectProvider: Using TonConnect in regular browser');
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
}

