import React, { Component, ErrorInfo, ReactNode } from 'react';
import { isInTelegramWebApp } from '../utils/telegramUtils';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class TonConnectErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('TonConnect Error Boundary caught an error:', error, errorInfo);
    
    // If we're in Telegram Web App and it's a DOM-related error, we can continue
    if (isInTelegramWebApp() && error.message.includes('Illegal constructor')) {
      console.log('Ignoring DOM constructor error in Telegram Web App');
      this.setState({ hasError: false });
      return;
    }
  }

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default fallback UI
      return (
        <div style={{
          padding: '20px',
          textAlign: 'center',
          backgroundColor: '#f0f0f0',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <h2>🌳 MoneyTree Game</h2>
          <p>Welcome to MoneyTree! This is a simplified version.</p>
          <p>Wallet features are temporarily disabled.</p>
          <button 
            onClick={() => this.setState({ hasError: false })}
            style={{
              padding: '10px 20px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              marginTop: '20px'
            }}
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

