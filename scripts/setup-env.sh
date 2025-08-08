#!/bin/bash

# MoneyTree Environment Setup Script
# This script helps set up environment files for different environments

set -e

echo "🌳 MoneyTree Environment Setup"
echo "=============================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

# Check if we're in the project root
if [ ! -f "package.json" ]; then
    print_error "Please run this script from the project root directory"
    exit 1
fi

# Create .env file from example if it doesn't exist
if [ ! -f ".env" ]; then
    if [ -f "env.example" ]; then
        cp env.example .env
        print_status "Created .env file from env.example"
    else
        print_error "env.example file not found. Please create it first."
        exit 1
    fi
else
    print_warning ".env file already exists. Skipping creation."
fi

# Function to setup environment for a specific type
setup_environment() {
    local env_type=$1
    local env_file="env.${env_type}"
    
    if [ -f "$env_file" ]; then
        print_info "Setting up $env_type environment..."
        
        # Copy the environment-specific file to .env
        cp "$env_file" .env
        print_status "Updated .env with $env_type configuration"
        
        # Show what needs to be configured
        echo ""
        print_info "Please update the following values in your .env file:"
        echo ""
        
        case $env_type in
            "development")
                echo "  • BOT_TOKEN - Your Telegram bot token from @BotFather"
                echo "  • REACT_APP_TON_API_KEY - Your TON API key"
                echo "  • REACT_APP_MANIFEST_URL - Your ngrok URL + /tonconnect-manifest.json"
                echo "  • REACT_APP_WEBAPP_URL - Your ngrok URL"
                echo "  • REACT_APP_TONCONSOLE_PROXY_URL - Your ngrok URL"
                echo "  • WALLET_MNEMONIC - Your testnet wallet mnemonic"
                echo "  • OWNER_ADDRESS - Your testnet wallet address"
                ;;
            "test")
                echo "  • BOT_TOKEN - Test bot token"
                echo "  • REACT_APP_TON_API_KEY - Test TON API key"
                echo "  • REACT_APP_LEEFS_CONTRACT_TESTNET - Test contract address"
                echo "  • WALLET_MNEMONIC - Test wallet mnemonic"
                echo "  • OWNER_ADDRESS - Test wallet address"
                ;;
            "production")
                echo "  • BOT_TOKEN - Production bot token"
                echo "  • REACT_APP_TON_API_KEY - Production TON API key"
                echo "  • REACT_APP_LEEFS_CONTRACT_MAINNET - Production contract address"
                echo "  • REACT_APP_MANIFEST_URL - Production domain + /tonconnect-manifest.json"
                echo "  • REACT_APP_WEBAPP_URL - Production domain"
                echo "  • REACT_APP_TONCONSOLE_PROXY_URL - Production domain"
                echo "  • WALLET_MNEMONIC - Production wallet mnemonic (keep secure!)"
                echo "  • OWNER_ADDRESS - Production wallet address"
                ;;
        esac
        
        echo ""
        print_warning "⚠️  IMPORTANT: Never commit your .env file to version control!"
        echo ""
    else
        print_error "$env_file not found"
        exit 1
    fi
}

# Main script logic
case "${1:-development}" in
    "development"|"dev")
        setup_environment "development"
        ;;
    "test")
        setup_environment "test"
        ;;
    "production"|"prod")
        setup_environment "production"
        ;;
    "all")
        print_info "Setting up all environment files..."
        for env in development test production; do
            if [ -f "env.$env" ]; then
                print_status "Created env.$env file"
            fi
        done
        print_info "Please copy the appropriate file to .env for your current environment"
        ;;
    *)
        echo "Usage: $0 [development|test|production|all]"
        echo ""
        echo "Options:"
        echo "  development, dev  - Set up development environment (default)"
        echo "  test             - Set up test environment"
        echo "  production, prod - Set up production environment"
        echo "  all              - Create all environment files"
        echo ""
        echo "Examples:"
        echo "  $0                    # Set up development environment"
        echo "  $0 development        # Set up development environment"
        echo "  $0 test              # Set up test environment"
        echo "  $0 production        # Set up production environment"
        exit 1
        ;;
esac

echo ""
print_status "Environment setup complete!"
echo ""
print_info "Next steps:"
echo "  1. Edit your .env file with the actual values"
echo "  2. Run 'npm install' to install dependencies"
echo "  3. Run 'npm start' to start the development server"
echo ""
print_warning "Remember to keep your .env file secure and never commit it to version control!"
