declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData: string;
        initDataUnsafe: any;
        version: string;
        platform: string;
        colorScheme: string;
        themeParams: any;
        isExpanded: boolean;
        viewportHeight: number;
        viewportStableHeight: number;
        headerColor: string;
        backgroundColor: string;
        isClosingConfirmationEnabled: boolean;
        backButton: any;
        mainButton: any;
        hapticFeedback: any;
        cloudStorage: any;
        isVersionAtLeast: (version: string) => boolean;
        setHeaderColor: (color: string) => void;
        setBackgroundColor: (color: string) => void;
        enableClosingConfirmation: () => void;
        disableClosingConfirmation: () => void;
        expand: () => void;
        close: () => void;
        ready: () => void;
        offEvent: (eventType: string, eventHandler: Function) => void;
        onEvent: (eventType: string, eventHandler: Function) => void;
        sendData: (data: string) => void;
        switchInlineQuery: (query: string, choose_chat_types?: string[]) => void;
        showPopup: (params: any, callback?: Function) => void;
        showAlert: (message: string, callback?: Function) => void;
        showConfirm: (message: string, callback?: Function) => void;
        showScanQrPopup: (params: any, callback?: Function) => void;
        closeScanQrPopup: (callback?: Function) => void;
        readTextFromClipboard: (callback?: Function) => void;
        requestWriteAccess: (callback?: Function) => void;
        requestContact: (callback?: Function) => void;
        invokeCustomMethod: (method: string, params?: any, callback?: Function) => void;
        isMainButtonVisible: boolean;
        isMainButtonActive: boolean;
        isMainButtonProgressVisible: boolean;
        isBackButtonVisible: boolean;
        isHapticFeedbackEnabled: boolean;
      };
    };
  }
}

export {};

