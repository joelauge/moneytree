import React from 'react';
import ReactDOM from 'react-dom/client';
import WebApp from '@twa-dev/sdk';
import App from './App';
import './index.css';
import { TelegramAppWrapper } from './components/TelegramAppWrapper';
import { ConditionalTonConnectProvider } from './components/ConditionalTonConnectProvider';

// Configure TON Connect
// Create React App automatically loads REACT_APP_ environment variables
const manifestUrl = process.env.REACT_APP_MANIFEST_URL;
if (!manifestUrl) {
  console.error('REACT_APP_MANIFEST_URL is not defined in environment variables');
  console.error('Available REACT_APP_ variables:', Object.keys(process.env).filter(key => key.startsWith('REACT_APP_')));
  throw new Error('REACT_APP_MANIFEST_URL is not defined in environment variables');
}

console.log('TON Connect manifest URL:', manifestUrl);

// Initialize Telegram WebApp
try {
  console.log('Initializing Telegram WebApp...');
  WebApp.ready();
  WebApp.setHeaderColor('#000000');
  WebApp.expand();
  console.log('Telegram WebApp initialized successfully');
} catch (error) {
  console.error('Error initializing Telegram WebApp:', error);
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

const root = ReactDOM.createRoot(rootElement);

// Add error boundary for React initialization
const ErrorFallback = ({ error }: { error: Error }) => (
  <div style={{ 
    padding: '20px', 
    color: 'red', 
    backgroundColor: '#f0f0f0',
    fontFamily: 'monospace',
    fontSize: '14px',
    minHeight: '100vh'
  }}>
    <h3>React Initialization Error:</h3>
    <p>{error.message}</p>
    <p>Stack: {error.stack}</p>
    <p>Manifest URL: {manifestUrl}</p>
    <button onClick={() => window.location.reload()}>Reload Page</button>
  </div>
);

try {
  console.log('React: Starting render...');
  
    root.render(
    <React.StrictMode>
      <TelegramAppWrapper>
        <ConditionalTonConnectProvider manifestUrl={manifestUrl}>
          <App />
        </ConditionalTonConnectProvider>
      </TelegramAppWrapper>
    </React.StrictMode>
  );
  
  console.log('React: Render completed successfully');
} catch (error) {
  console.error('React: Error during render:', error);
  
  // Render error fallback
  root.render(
    <ErrorFallback error={error instanceof Error ? error : new Error('Unknown error')} />
  );
} 