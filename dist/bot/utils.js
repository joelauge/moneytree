"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isTestnet = exports.isTest = exports.isProduction = exports.isDevelopment = exports.getEnvNumber = exports.getEnvBool = exports.getEnv = exports.loadEnvironmentVariables = void 0;
const dotenv_1 = require("dotenv");
const path_1 = __importDefault(require("path"));
/**
 * Load environment variables based on the current environment
 * This utility ensures consistent environment loading across the application
 */
function loadEnvironmentVariables() {
    const nodeEnv = process.env.NODE_ENV || 'development';
    // Load the appropriate .env file based on environment
    const envFiles = [
        `.env.${nodeEnv}`,
        '.env'
    ];
    for (const envFile of envFiles) {
        const envPath = path_1.default.resolve(process.cwd(), envFile);
        try {
            (0, dotenv_1.config)({ path: envPath });
            console.log(`Loaded environment variables from: ${envFile}`);
        }
        catch (error) {
            // Silently continue if file doesn't exist
            console.log(`Environment file not found: ${envFile}`);
        }
    }
    // Log current environment
    console.log(`Environment: ${nodeEnv}`);
    console.log(`Node environment: ${process.env.NODE_ENV}`);
}
exports.loadEnvironmentVariables = loadEnvironmentVariables;
/**
 * Get environment variable with fallback
 * @param key - Environment variable key
 * @param fallback - Fallback value if not found
 * @returns Environment variable value or fallback
 */
function getEnv(key, fallback) {
    const value = process.env[key];
    if (value === undefined && fallback === undefined) {
        throw new Error(`Environment variable ${key} is required but not set`);
    }
    return value || fallback;
}
exports.getEnv = getEnv;
/**
 * Get boolean environment variable
 * @param key - Environment variable key
 * @param fallback - Fallback value if not found
 * @returns Boolean value
 */
function getEnvBool(key, fallback = false) {
    const value = process.env[key];
    if (value === undefined) {
        return fallback;
    }
    return value.toLowerCase() === 'true';
}
exports.getEnvBool = getEnvBool;
/**
 * Get number environment variable
 * @param key - Environment variable key
 * @param fallback - Fallback value if not found
 * @returns Number value
 */
function getEnvNumber(key, fallback) {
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
exports.getEnvNumber = getEnvNumber;
/**
 * Check if we're in development mode
 */
function isDevelopment() {
    return process.env.NODE_ENV === 'development';
}
exports.isDevelopment = isDevelopment;
/**
 * Check if we're in production mode
 */
function isProduction() {
    return process.env.NODE_ENV === 'production';
}
exports.isProduction = isProduction;
/**
 * Check if we're in test mode
 */
function isTest() {
    return process.env.NODE_ENV === 'test';
}
exports.isTest = isTest;
/**
 * Check if we're using testnet
 */
function isTestnet() {
    return getEnvBool('REACT_APP_TESTNET', true);
}
exports.isTestnet = isTestnet;
// Auto-load environment variables when this module is imported
loadEnvironmentVariables();
