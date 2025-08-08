import { config } from 'dotenv';
import path from 'path';

/**
 * Load environment variables based on the current environment
 * This utility ensures consistent environment loading across the application
 */
export function loadEnvironmentVariables(): void {
  const nodeEnv = process.env.NODE_ENV || 'development';
  
  // Load the appropriate .env file based on environment
  const envFiles = [
    `.env.${nodeEnv}`,
    '.env'
  ];

  for (const envFile of envFiles) {
    const envPath = path.resolve(process.cwd(), envFile);
    try {
      config({ path: envPath });
      console.log(`Loaded environment variables from: ${envFile}`);
    } catch (error) {
      // Silently continue if file doesn't exist
      console.log(`Environment file not found: ${envFile}`);
    }
  }

  // Log current environment
  console.log(`Environment: ${nodeEnv}`);
  console.log(`Node environment: ${process.env.NODE_ENV}`);
}

/**
 * Get environment variable with fallback
 * @param key - Environment variable key
 * @param fallback - Fallback value if not found
 * @returns Environment variable value or fallback
 */
export function getEnv(key: string, fallback?: string): string {
  const value = process.env[key];
  if (value === undefined && fallback === undefined) {
    throw new Error(`Environment variable ${key} is required but not set`);
  }
  return value || fallback!;
}

/**
 * Get boolean environment variable
 * @param key - Environment variable key
 * @param fallback - Fallback value if not found
 * @returns Boolean value
 */
export function getEnvBool(key: string, fallback: boolean = false): boolean {
  const value = process.env[key];
  if (value === undefined) {
    return fallback;
  }
  return value.toLowerCase() === 'true';
}

/**
 * Get number environment variable
 * @param key - Environment variable key
 * @param fallback - Fallback value if not found
 * @returns Number value
 */
export function getEnvNumber(key: string, fallback?: number): number {
  const value = process.env[key];
  if (value === undefined) {
    if (fallback === undefined) {
      throw new Error(`Environment variable ${key} is required but not set`);
    }
    return fallback;
  }
  const num = parseInt(value, 10);
  if (isNaN(num)) {
    throw new Error(`Environment variable ${key} must be a valid number`);
  }
  return num;
}

/**
 * Check if we're in development mode
 */
export function isDevelopment(): boolean {
  return process.env.NODE_ENV === 'development';
}

/**
 * Check if we're in production mode
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Check if we're in test mode
 */
export function isTest(): boolean {
  return process.env.NODE_ENV === 'test';
}

/**
 * Check if we're using testnet
 */
export function isTestnet(): boolean {
  return getEnvBool('REACT_APP_TESTNET', true);
}

// Auto-load environment variables when this module is imported
loadEnvironmentVariables();
