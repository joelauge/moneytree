import React from 'react';
import { isInTelegramWebApp } from '../utils/telegramUtils';

interface TelegramAppWrapperProps {
  children: React.ReactNode;
}

export function TelegramAppWrapper({ children }: TelegramAppWrapperProps) {
  const inTelegram = isInTelegramWebApp();
  
  // Initialize Telegram Web App if we're in Telegram
  React.useEffect(() => {
    if (inTelegram && window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready();
      window.Telegram.WebApp.expand();
      window.Telegram.WebApp.setHeaderColor('#4CAF50');
      
      console.log('Telegram Web App initialized:', {
        user: window.Telegram.WebApp.initDataUnsafe?.user,
        platform: window.Telegram.WebApp.platform,
        version: window.Telegram.WebApp.version
      });
    }
  }, [inTelegram]);
  
  if (inTelegram) {
    // Render the full game in Telegram Web App
    console.log('TelegramAppWrapper: Rendering full game in Telegram Web App');
    return <>{children}</>;
  }
  
  // Render the full app for regular browsers
  return <>{children}</>;
}
