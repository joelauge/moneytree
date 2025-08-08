// Utility functions for Telegram Web App compatibility

export const isTelegramWebApp = (): boolean => {
  return typeof window !== 'undefined' && 
         'Telegram' in window && 
         'WebApp' in (window as any).Telegram;
};

export const isInTelegramWebApp = (): boolean => {
  try {
    return isTelegramWebApp() && (window as any).Telegram.WebApp.initData !== '';
  } catch {
    return false;
  }
};

export const shouldDisableTonConnect = (): boolean => {
  // Disable TonConnect in Telegram Web App due to DOM restrictions
  return isInTelegramWebApp();
};

export const getTelegramWebAppInfo = () => {
  if (!isTelegramWebApp()) {
    return null;
  }
  
  try {
    const webApp = (window as any).Telegram.WebApp;
    return {
      initData: webApp.initData,
      initDataUnsafe: webApp.initDataUnsafe,
      version: webApp.version,
      platform: webApp.platform,
      colorScheme: webApp.colorScheme,
      themeParams: webApp.themeParams,
      isExpanded: webApp.isExpanded,
      viewportHeight: webApp.viewportHeight,
      viewportStableHeight: webApp.viewportStableHeight,
      headerColor: webApp.headerColor,
      backgroundColor: webApp.backgroundColor,
      isClosingConfirmationEnabled: webApp.isClosingConfirmationEnabled,
      backButton: webApp.backButton,
      mainButton: webApp.mainButton,
      hapticFeedback: webApp.hapticFeedback,
      cloudStorage: webApp.cloudStorage,
      isVersionAtLeast: webApp.isVersionAtLeast,
      setHeaderColor: webApp.setHeaderColor,
      setBackgroundColor: webApp.setBackgroundColor,
      enableClosingConfirmation: webApp.enableClosingConfirmation,
      disableClosingConfirmation: webApp.disableClosingConfirmation,
      expand: webApp.expand,
      close: webApp.close,
      ready: webApp.ready,
      offEvent: webApp.offEvent,
      onEvent: webApp.onEvent,
      sendData: webApp.sendData,
      switchInlineQuery: webApp.switchInlineQuery,
      showPopup: webApp.showPopup,
      showAlert: webApp.showAlert,
      showConfirm: webApp.showConfirm,
      showScanQrPopup: webApp.showScanQrPopup,
      closeScanQrPopup: webApp.closeScanQrPopup,
      readTextFromClipboard: webApp.readTextFromClipboard,
      requestWriteAccess: webApp.requestWriteAccess,
      requestContact: webApp.requestContact,
      invokeCustomMethod: webApp.invokeCustomMethod,
      isMainButtonVisible: webApp.isMainButtonVisible,
      isMainButtonActive: webApp.isMainButtonActive,
      isMainButtonProgressVisible: webApp.isMainButtonProgressVisible,
      isBackButtonVisible: webApp.isBackButtonVisible,
      isHapticFeedbackEnabled: webApp.isHapticFeedbackEnabled,
    };
  } catch (error) {
    console.error('Error getting Telegram WebApp info:', error);
    return null;
  }
};
