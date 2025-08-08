declare global {
  interface Window {
    TelegramGameProxy?: {
      shareScore: () => void;
      initParams: any;
    };
  }
}

export const shareScoreInTelegram = (score: number, level: number) => {
  if (typeof window !== 'undefined' && window.TelegramGameProxy) {
    // This will trigger Telegram's native share dialog
    window.TelegramGameProxy.shareScore();
  } else {
    // Fallback for non-Telegram environments
    const shareText = `🌳 I reached level ${level} with ${score} coins in MoneyTree! 🎮`;
    const shareUrl = window.location.href;
    
    if (navigator.share) {
      navigator.share({
        title: 'MoneyTree Game',
        text: shareText,
        url: shareUrl
      });
    } else {
      // Copy to clipboard as fallback
      navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      alert('Score copied to clipboard!');
    }
  }
};

export const getTelegramGameParams = () => {
  if (typeof window !== 'undefined' && window.TelegramGameProxy?.initParams) {
    return window.TelegramGameProxy.initParams;
  }
  return null;
};

