#!/usr/bin/env node

/**
 * Test script for environment validation
 */

// Set up test environment variables
process.env.NODE_ENV = 'test';
process.env.BOT_TOKEN = 'test_bot_token';
process.env.BOT_SERVER_PORT = '3006';
process.env.REACT_APP_TESTNET = 'true';
process.env.REACT_APP_TON_ENDPOINT = 'https://testnet.toncenter.com/api/v2/jsonRPC';
process.env.REACT_APP_TON_API_KEY = 'test_ton_api_key';
process.env.REACT_APP_LEEFS_CONTRACT_TESTNET = '0:0000000000000000000000000000000000000000000000000000000000000000';
process.env.REACT_APP_LEEFS_CONTRACT_MAINNET = '0:0000000000000000000000000000000000000000000000000000000000000000';
process.env.REACT_APP_MANIFEST_URL = 'https://test.example.com/tonconnect-manifest.json';
process.env.REACT_APP_WEBAPP_URL = 'https://test.example.com';
process.env.REACT_APP_TONCONSOLE_PROXY_URL = 'https://test.example.com';
process.env.WALLET_MNEMONIC = 'test wallet mnemonic for testing purposes only';
process.env.OWNER_ADDRESS = '0:0000000000000000000000000000000000000000000000000000000000000000';
process.env.REACT_APP_DEBUG = 'false';
process.env.REACT_APP_LOG_LEVEL = 'error';

console.log('🧪 Testing Environment Validation...\n');

try {
  // Test the validation functions
  const { 
    validateEnvironment, 
    validateEnvironmentWithDefaults, 
    checkRequiredEnvVars, 
    getEnvironmentSummary 
  } = require('../src/utils/envValidation.ts');

  console.log('1. Testing validateEnvironment...');
  const config = validateEnvironment();
  console.log('✅ validateEnvironment passed');
  console.log('   Environment:', config.NODE_ENV);
  console.log('   Is Testnet:', config.REACT_APP_TESTNET);
  console.log('   Debug Mode:', config.REACT_APP_DEBUG);
  console.log('   Log Level:', config.REACT_APP_LOG_LEVEL);

  console.log('\n2. Testing validateEnvironmentWithDefaults...');
  const configWithDefaults = validateEnvironmentWithDefaults();
  console.log('✅ validateEnvironmentWithDefaults passed');

  console.log('\n3. Testing checkRequiredEnvVars...');
  const hasRequiredVars = checkRequiredEnvVars();
  console.log('✅ checkRequiredEnvVars passed');
  console.log('   Has required vars:', hasRequiredVars);

  console.log('\n4. Testing getEnvironmentSummary...');
  const summary = getEnvironmentSummary();
  console.log('✅ getEnvironmentSummary passed');
  console.log('   Summary:', JSON.stringify(summary, null, 2));

  console.log('\n🎉 All environment validation tests passed!');

} catch (error) {
  console.error('❌ Environment validation test failed:', error.message);
  process.exit(1);
}
