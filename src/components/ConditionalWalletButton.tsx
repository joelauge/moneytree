import React from 'react';
import { TonConnectButton } from '@tonconnect/ui-react';
import { isInTelegramWebApp } from '../utils/telegramUtils';
import { TelegramWalletButton } from './TelegramWalletButton';

export function ConditionalWalletButton() {
  const inTelegram = isInTelegramWebApp();
  
  if (inTelegram) {
    // Use Telegram's native wallet system
    return <TelegramWalletButton />;
  }
  
  // Use TonConnect for regular browsers
  return <TonConnectButton />;
}
