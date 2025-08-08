#!/usr/bin/env node

/**
 * Script to generate tonconnect-manifest.json from template and environment variables
 */

const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

function generateManifest() {
  const templatePath = path.join(__dirname, '../public/tonconnect-manifest.template.json');
  const outputPath = path.join(__dirname, '../public/tonconnect-manifest.json');
  
  // Read template
  const template = fs.readFileSync(templatePath, 'utf8');
  
  // Get webapp URL from environment
  const webappUrl = process.env.REACT_APP_WEBAPP_URL || 'https://example.com';
  
  // Replace placeholders
  const manifest = template
    .replace(/\{\{WEBAPP_URL\}\}/g, webappUrl);
  
  // Write generated manifest
  fs.writeFileSync(outputPath, manifest);
  
  console.log('✅ Generated tonconnect-manifest.json');
  console.log(`   WebApp URL: ${webappUrl}`);
}

// Run if called directly
if (require.main === module) {
  try {
    generateManifest();
  } catch (error) {
    console.error('❌ Failed to generate manifest:', error.message);
    process.exit(1);
  }
}

module.exports = { generateManifest };
