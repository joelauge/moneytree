import { z } from 'zod';

// Simple environment validation schema
const envSchema = z.object({
  // Node environment
  NODE_ENV: z.string().default('development'),
  
  // Telegram Bot Configuration
  BOT_TOKEN: z.string().min(1, 'BOT_TOKEN is required'),
  BOT_SERVER_PORT: z.string().default('3005'),
  
  // TON Blockchain Configuration
  REACT_APP_TESTNET: z.string().default('true'),
  REACT_APP_TON_ENDPOINT: z.string().url('REACT_APP_TON_ENDPOINT must be a valid URL').default('https://testnet.toncenter.com/api/v2/jsonRPC'),
  REACT_APP_TON_API_KEY: z.string().min(1, 'REACT_APP_TON_API_KEY is required'),
  
  // Smart Contract Addresses
  REACT_APP_LEEFS_CONTRACT_TESTNET: z.string().default('0:0000000000000000000000000000000000000000000000000000000000000000'),
  REACT_APP_LEEFS_CONTRACT_MAINNET: z.string().default('0:0000000000000000000000000000000000000000000000000000000000000000'),
  
  // TON Connect Configuration
  REACT_APP_MANIFEST_URL: z.string().url('REACT_APP_MANIFEST_URL must be a valid URL').default('https://example.com/tonconnect-manifest.json'),
  REACT_APP_WEBAPP_URL: z.string().url('REACT_APP_WEBAPP_URL must be a valid URL').default('https://example.com'),
  REACT_APP_TONCONSOLE_PROXY_URL: z.string().url('REACT_APP_TONCONSOLE_PROXY_URL must be a valid URL').default('https://example.com'),
  
  // Wallet Configuration
  WALLET_MNEMONIC: z.string().default(''),
  OWNER_ADDRESS: z.string().default('0:0000000000000000000000000000000000000000000000000000000000000000'),
  
  // Optional Configuration
  REACT_APP_DEBUG: z.string().optional(),
  REACT_APP_LOG_LEVEL: z.string().default('info'),
});

// Type inference from the schema
export type EnvironmentConfig = z.infer<typeof envSchema>;

/**
 * Validate environment variables and return a typed configuration object
 * @throws {Error} If validation fails
 */
export function validateEnvironment(): EnvironmentConfig {
  try {
    const result = envSchema.safeParse(process.env);
    
    if (!result.success) {
      const errors = result.error.issues.map(err => 
        `${err.path.join('.')}: ${err.message}`
      ).join('\n');
      
      throw new Error(`Environment validation failed:\n${errors}`);
    }
    
    return result.data;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Unknown error during environment validation');
  }
}

/**
 * Validate environment variables and return a configuration object with defaults
 * This is a more lenient version that doesn't throw on missing optional variables
 */
export function validateEnvironmentWithDefaults(): EnvironmentConfig {
  try {
    // Create a copy of process.env with defaults
    const envWithDefaults = {
      NODE_ENV: process.env.NODE_ENV || 'development',
      BOT_TOKEN: process.env.BOT_TOKEN || '',
      BOT_SERVER_PORT: process.env.BOT_SERVER_PORT || '3005',
      REACT_APP_TESTNET: process.env.REACT_APP_TESTNET || 'true',
      REACT_APP_TON_ENDPOINT: process.env.REACT_APP_TON_ENDPOINT || 'https://testnet.toncenter.com/api/v2/jsonRPC',
      REACT_APP_TON_API_KEY: process.env.REACT_APP_TON_API_KEY || '',
      REACT_APP_LEEFS_CONTRACT_TESTNET: process.env.REACT_APP_LEEFS_CONTRACT_TESTNET || '0:0000000000000000000000000000000000000000000000000000000000000000',
      REACT_APP_LEEFS_CONTRACT_MAINNET: process.env.REACT_APP_LEEFS_CONTRACT_MAINNET || '0:0000000000000000000000000000000000000000000000000000000000000000',
      REACT_APP_MANIFEST_URL: process.env.REACT_APP_MANIFEST_URL || 'https://example.com/tonconnect-manifest.json',
      REACT_APP_WEBAPP_URL: process.env.REACT_APP_WEBAPP_URL || 'https://example.com',
      REACT_APP_TONCONSOLE_PROXY_URL: process.env.REACT_APP_TONCONSOLE_PROXY_URL || 'https://example.com',
      WALLET_MNEMONIC: process.env.WALLET_MNEMONIC || '',
      OWNER_ADDRESS: process.env.OWNER_ADDRESS || '0:0000000000000000000000000000000000000000000000000000000000000000',
      REACT_APP_DEBUG: process.env.REACT_APP_DEBUG || 'false',
      REACT_APP_LOG_LEVEL: process.env.REACT_APP_LOG_LEVEL || 'info',
      ...process.env
    };
    
    const result = envSchema.safeParse(envWithDefaults);
    
    if (!result.success) {
      console.warn('Environment validation warnings:', result.error.issues);
      // Return a minimal valid config for development
      return {
        NODE_ENV: 'development',
        BOT_TOKEN: '',
        BOT_SERVER_PORT: '3005',
        REACT_APP_TESTNET: 'true',
        REACT_APP_TON_ENDPOINT: 'https://testnet.toncenter.com/api/v2/jsonRPC',
        REACT_APP_TON_API_KEY: '',
        REACT_APP_LEEFS_CONTRACT_TESTNET: '0:0000000000000000000000000000000000000000000000000000000000000000',
        REACT_APP_LEEFS_CONTRACT_MAINNET: '0:0000000000000000000000000000000000000000000000000000000000000000',
        REACT_APP_MANIFEST_URL: 'https://example.com/tonconnect-manifest.json',
        REACT_APP_WEBAPP_URL: 'https://example.com',
        REACT_APP_TONCONSOLE_PROXY_URL: 'https://example.com',
        WALLET_MNEMONIC: '',
        OWNER_ADDRESS: '0:0000000000000000000000000000000000000000000000000000000000000000',
        REACT_APP_DEBUG: 'false',
        REACT_APP_LOG_LEVEL: 'info',
      };
    }
    
    return result.data;
  } catch (error) {
    console.error('Error in validateEnvironmentWithDefaults:', error);
    // Return a minimal valid config
    return {
      NODE_ENV: 'development',
      BOT_TOKEN: '',
      BOT_SERVER_PORT: '3005',
      REACT_APP_TESTNET: 'true',
      REACT_APP_TON_ENDPOINT: 'https://testnet.toncenter.com/api/v2/jsonRPC',
      REACT_APP_TON_API_KEY: '',
      REACT_APP_LEEFS_CONTRACT_TESTNET: '0:0000000000000000000000000000000000000000000000000000000000000000',
      REACT_APP_LEEFS_CONTRACT_MAINNET: '0:0000000000000000000000000000000000000000000000000000000000000000',
      REACT_APP_MANIFEST_URL: 'https://example.com/tonconnect-manifest.json',
      REACT_APP_WEBAPP_URL: 'https://example.com',
      REACT_APP_TONCONSOLE_PROXY_URL: 'https://example.com',
      WALLET_MNEMONIC: '',
      OWNER_ADDRESS: '0:0000000000000000000000000000000000000000000000000000000000000000',
      REACT_APP_DEBUG: 'false',
      REACT_APP_LOG_LEVEL: 'info',
    };
  }
}

/**
 * Get a validated environment variable with a specific schema
 */
export function getValidatedEnv<T>(key: string, schema: z.ZodType<T>): T {
  const value = process.env[key];
  const result = schema.safeParse(value);
  
  if (!result.success) {
    throw new Error(`Invalid environment variable ${key}: ${result.error.issues[0]?.message || 'Unknown error'}`);
  }
  
  return result.data;
}

/**
 * Check if all required environment variables are present
 */
export function checkRequiredEnvVars(): boolean {
  try {
    validateEnvironment();
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Get a summary of the current environment configuration
 */
export function getEnvironmentSummary() {
  const config = validateEnvironmentWithDefaults();
  
  return {
    environment: config.NODE_ENV,
    isTestnet: config.REACT_APP_TESTNET === 'true',
    debugMode: config.REACT_APP_DEBUG === 'true',
    logLevel: config.REACT_APP_LOG_LEVEL,
    hasBotToken: !!config.BOT_TOKEN,
    hasTonApiKey: !!config.REACT_APP_TON_API_KEY,
    hasWalletMnemonic: !!config.WALLET_MNEMONIC,
    tonEndpoint: config.REACT_APP_TON_ENDPOINT,
    webappUrl: config.REACT_APP_WEBAPP_URL,
    manifestUrl: config.REACT_APP_MANIFEST_URL,
  };
}
