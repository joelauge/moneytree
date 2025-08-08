import { validateEnvironment, validateEnvironmentWithDefaults, type EnvironmentConfig } from './envValidation';

/**
 * Centralized configuration service
 * This module provides a single source of truth for all application configuration
 */

// Load and validate environment variables
let _config: EnvironmentConfig | null = null;

/**
 * Get the validated environment configuration
 * @returns Typed environment configuration
 */
export function getConfig(): EnvironmentConfig {
  if (!_config) {
    try {
      _config = validateEnvironment();
    } catch (error) {
      console.warn('Environment validation failed, using defaults:', error);
      _config = validateEnvironmentWithDefaults();
    }
  }
  return _config;
}

/**
 * Get configuration with defaults (more lenient)
 * @returns Environment configuration with defaults
 */
export function getConfigWithDefaults(): EnvironmentConfig {
  return validateEnvironmentWithDefaults();
}

/**
 * Reset the cached configuration (useful for testing)
 */
export function resetConfig(): void {
  _config = null;
}

// Export the configuration type
export type { EnvironmentConfig };

// Export convenience getters for commonly used values
export const config = {
  // Environment info
  get isDevelopment(): boolean {
    return getConfig().NODE_ENV === 'development';
  },
  
  get isProduction(): boolean {
    return getConfig().NODE_ENV === 'production';
  },
  
  get isTest(): boolean {
    return getConfig().NODE_ENV === 'test';
  },
  
  get isTestnet(): boolean {
    return getConfig().REACT_APP_TESTNET === 'true';
  },
  
  // Telegram Bot Configuration
  get botToken(): string {
    return getConfig().BOT_TOKEN;
  },
  
  get botServerPort(): number {
    return parseInt(getConfig().BOT_SERVER_PORT, 10);
  },
  
  // TON Blockchain Configuration
  get tonEndpoint(): string {
    return getConfig().REACT_APP_TON_ENDPOINT;
  },
  
  get tonApiKey(): string {
    return getConfig().REACT_APP_TON_API_KEY;
  },
  
  // Smart Contract Addresses
  get leefsContractTestnet(): string {
    return getConfig().REACT_APP_LEEFS_CONTRACT_TESTNET;
  },
  
  get leefsContractMainnet(): string {
    return getConfig().REACT_APP_LEEFS_CONTRACT_MAINNET;
  },
  
  get leefsContractAddress(): string {
    const cfg = getConfig();
    return cfg.REACT_APP_TESTNET ? cfg.REACT_APP_LEEFS_CONTRACT_TESTNET : cfg.REACT_APP_LEEFS_CONTRACT_MAINNET;
  },
  
  // TON Connect Configuration
  get manifestUrl(): string {
    return getConfig().REACT_APP_MANIFEST_URL;
  },
  
  get webappUrl(): string {
    return getConfig().REACT_APP_WEBAPP_URL;
  },
  
  get tonConsoleProxyUrl(): string {
    return getConfig().REACT_APP_TONCONSOLE_PROXY_URL;
  },
  
  // Wallet Configuration
  get walletMnemonic(): string {
    return getConfig().WALLET_MNEMONIC;
  },
  
  get ownerAddress(): string {
    return getConfig().OWNER_ADDRESS;
  },
  
  // Debug Configuration
  get debug(): boolean {
    return getConfig().REACT_APP_DEBUG === 'true';
  },
  
  get logLevel(): string {
    return getConfig().REACT_APP_LOG_LEVEL;
  },
  
  // Production-specific features
  get enableAnalytics(): boolean {
    const cfg = getConfig();
    return cfg.NODE_ENV === 'production' && (cfg as any).REACT_APP_ENABLE_ANALYTICS !== false;
  },
  
  get enableErrorTracking(): boolean {
    const cfg = getConfig();
    return cfg.NODE_ENV === 'production' && (cfg as any).REACT_APP_ENABLE_ERROR_TRACKING !== false;
  },
  
  get enableSecurityHeaders(): boolean {
    const cfg = getConfig();
    return cfg.NODE_ENV === 'production' && (cfg as any).REACT_APP_ENABLE_SECURITY_HEADERS !== false;
  },
  
  get enableCSP(): boolean {
    const cfg = getConfig();
    return cfg.NODE_ENV === 'production' && (cfg as any).REACT_APP_ENABLE_CSP !== false;
  },
  
  get rateLimitEnabled(): boolean {
    const cfg = getConfig();
    return cfg.NODE_ENV === 'production' && (cfg as any).REACT_APP_RATE_LIMIT_ENABLED !== false;
  },
};

/**
 * Configuration for different environments
 */
export const environmentConfig = {
  development: {
    name: 'development',
    isTestnet: true,
    debug: true,
    logLevel: 'debug',
    features: {
      analytics: false,
      errorTracking: false,
      securityHeaders: false,
      csp: false,
      rateLimit: false,
    },
  },
  
  test: {
    name: 'test',
    isTestnet: true,
    debug: false,
    logLevel: 'error',
    features: {
      analytics: false,
      errorTracking: false,
      securityHeaders: false,
      csp: false,
      rateLimit: false,
    },
  },
  
  production: {
    name: 'production',
    isTestnet: false,
    debug: false,
    logLevel: 'error',
    features: {
      analytics: true,
      errorTracking: true,
      securityHeaders: true,
      csp: true,
      rateLimit: true,
    },
  },
};

/**
 * Get environment-specific configuration
 * @returns Environment configuration object
 */
export function getEnvironmentConfig() {
  const nodeEnv = getConfig().NODE_ENV;
  return environmentConfig[nodeEnv as keyof typeof environmentConfig];
}

/**
 * Check if a feature is enabled for the current environment
 * @param feature - Feature name
 * @returns Whether the feature is enabled
 */
export function isFeatureEnabled(feature: keyof typeof environmentConfig.development.features): boolean {
  const envConfig = getEnvironmentConfig();
  return envConfig.features[feature];
}

/**
 * Get all configuration as a plain object (useful for debugging)
 * @returns Configuration object
 */
export function getConfigAsObject(): Record<string, any> {
  const cfg = getConfig();
  return {
    environment: cfg.NODE_ENV,
    isTestnet: cfg.REACT_APP_TESTNET,
    debug: cfg.REACT_APP_DEBUG,
    logLevel: cfg.REACT_APP_LOG_LEVEL,
    botToken: cfg.BOT_TOKEN ? '[SET]' : '[NOT SET]',
    tonApiKey: cfg.REACT_APP_TON_API_KEY ? '[SET]' : '[NOT SET]',
    walletMnemonic: cfg.WALLET_MNEMONIC ? '[SET]' : '[NOT SET]',
    tonEndpoint: cfg.REACT_APP_TON_ENDPOINT,
    leefsContractAddress: cfg.REACT_APP_TESTNET === 'true' ? cfg.REACT_APP_LEEFS_CONTRACT_TESTNET : cfg.REACT_APP_LEEFS_CONTRACT_MAINNET,
    manifestUrl: cfg.REACT_APP_MANIFEST_URL,
    webappUrl: cfg.REACT_APP_WEBAPP_URL,
    tonConsoleProxyUrl: cfg.REACT_APP_TONCONSOLE_PROXY_URL,
  };
}

// Auto-initialize configuration on module load
try {
  getConfig();
} catch (error) {
  console.warn('Failed to initialize configuration:', error);
}
