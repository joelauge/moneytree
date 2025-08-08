#!/usr/bin/env node

/**
 * Script to verify that all Node.js scripts have proper dotenv configuration
 */

const fs = require('fs');
const path = require('path');

// Scripts that should have dotenv configuration
const scriptsToCheck = [
  'scripts/deploy.ts',
  'scripts/deploy.js',
  'scripts/mint-test-tokens.ts',
  'scripts/mint-direct.ts',
  'scripts/deploy-with-tonconnect.ts',
  'scripts/show-wallet.ts',
  'scripts/check-and-mint.ts',
  'scripts/deployLeefsCoin.ts',
  'src/bot/server.ts'
];

// Patterns that indicate dotenv is configured
const dotenvPatterns = [
  /require\(['"]dotenv['"]\)\.config\(\)/,
  /import.*dotenv.*config/,
  /import.*from ['"]dotenv['"]/,
  /import.*dotenv/,
  /import.*env.*from.*utils/,
  /import.*utils\/env/,
  /import.*\.\.\/utils\/env/
];

function checkScript(scriptPath) {
  if (!fs.existsSync(scriptPath)) {
    console.log(`⚠️  ${scriptPath} - File not found`);
    return false;
  }

  const content = fs.readFileSync(scriptPath, 'utf8');
  const hasDotenv = dotenvPatterns.some(pattern => pattern.test(content));
  
  if (hasDotenv) {
    console.log(`✅ ${scriptPath} - Has dotenv configuration`);
    return true;
  } else {
    console.log(`❌ ${scriptPath} - Missing dotenv configuration`);
    return false;
  }
}

function main() {
  console.log('🔍 Checking dotenv configuration in scripts...\n');
  
  let passed = 0;
  let failed = 0;
  
  scriptsToCheck.forEach(script => {
    if (checkScript(script)) {
      passed++;
    } else {
      failed++;
    }
  });
  
  console.log(`\n📊 Results: ${passed} passed, ${failed} failed`);
  
  if (failed > 0) {
    console.log('\n💡 Scripts that need dotenv configuration:');
    scriptsToCheck.forEach(script => {
      if (!fs.existsSync(script)) return;
      const content = fs.readFileSync(script, 'utf8');
      const hasDotenv = dotenvPatterns.some(pattern => pattern.test(content));
      if (!hasDotenv) {
        console.log(`   - ${script}`);
      }
    });
    process.exit(1);
  } else {
    console.log('\n🎉 All scripts have proper dotenv configuration!');
  }
}

if (require.main === module) {
  main();
}
