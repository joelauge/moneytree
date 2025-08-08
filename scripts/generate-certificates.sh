#!/bin/bash

# Create certificates directory if it doesn't exist
mkdir -p certificates

# Generate SSL certificate and key
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout certificates/key.pem \
  -out certificates/cert.pem \
  -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost"

# Make the script executable
chmod +x scripts/generate-certificates.sh

echo "SSL certificates generated successfully!" 