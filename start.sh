#!/bin/bash

echo "🌳 Starting Money Tree development environment..."

# Kill any existing processes on our ports
echo "🧹 Cleaning up existing processes..."
lsof -ti :3000 | xargs kill -9 2>/dev/null
lsof -ti :3001 | xargs kill -9 2>/dev/null

# Start ngrok in the background
echo "🔒 Starting ngrok..."
ngrok http 3000 > /dev/null 2>&1 &
NGROK_PID=$!

# Wait for ngrok to be ready
sleep 2

# Get the ngrok URL
NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | jq -r '.tunnels[0].public_url')
echo "🌍 ngrok URL: $NGROK_URL"

# Update the .env file with the new ngrok URL
sed -i '' "s#REACT_APP_WEBAPP_URL=.*#REACT_APP_WEBAPP_URL=$NGROK_URL#" .env

# Start React app in the background
echo "⚛️  Starting React development server..."
PORT=3000 BROWSER=none npm start &
REACT_PID=$!

# Wait for React app to start
sleep 5

# Start the bot server
echo "🤖 Starting bot server..."
npm run bot

# Cleanup function
cleanup() {
    echo "🧹 Cleaning up..."
    kill $NGROK_PID 2>/dev/null
    kill $REACT_PID 2>/dev/null
    lsof -ti :3000 | xargs kill -9 2>/dev/null
    lsof -ti :3001 | xargs kill -9 2>/dev/null
    exit 0
}

# Set up cleanup on script exit
trap cleanup EXIT

# Wait for Ctrl+C
wait 