import React from 'react';
import './LoadingScreen.css';
import moneyTreeLogo from '../assets/moneytree_logo.png';

interface LoadingScreenProps {
  progress: number; // 0 to 1
}

export default function LoadingScreen({ progress }: LoadingScreenProps) {
  return (
    <div className="loading-screen">
      <img src={moneyTreeLogo} alt="MoneyTree Logo" className="loading-logo" />
      <div className="progress-container">
        <div 
          className="progress-bar" 
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <div className="loading-text">
        {Math.floor(progress * 100)}%
      </div>
    </div>
  );
} 