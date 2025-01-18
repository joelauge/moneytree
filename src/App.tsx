import React, { useState, useEffect } from 'react';
import { TonConnectButton } from '@tonconnect/ui-react';
import { useTonConnect } from './hooks/useTonConnect';
import GameTree from './components/GameTree';
import UpgradePanel from './components/UpgradePanel';
import './App.css';

declare global {
  interface Window {
    Telegram: {
      WebApp: {
        ready: () => void;
        expand: () => void;
      };
    };
  }
}

function App() {
  const { connected } = useTonConnect();
  const [coins, setCoins] = useState(0);
  const [treeLevel, setTreeLevel] = useState(1);

  useEffect(() => {
    // Initialize Telegram Mini App
    window.Telegram.WebApp.ready();
    window.Telegram.WebApp.expand();
  }, []);

  const handleTap = () => {
    const baseCoins = Math.floor(Math.random() * 5) + 1;
    const multiplier = treeLevel * 0.5;
    setCoins(prev => prev + baseCoins * multiplier);
  };

  const handleUpgrade = (cost: number) => {
    if (coins >= cost) {
      setCoins(prev => prev - cost);
      setTreeLevel(prev => prev + 1);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <TonConnectButton />
        <h1>Money Tree Game</h1>
        <div className="stats">
          <p>Coins: {coins.toFixed(2)}</p>
          <p>Tree Level: {treeLevel}</p>
        </div>
      </header>
      
      <main>
        <GameTree onTap={handleTap} level={treeLevel} />
        <UpgradePanel 
          coins={coins}
          treeLevel={treeLevel}
          onUpgrade={handleUpgrade}
        />
      </main>
    </div>
  );
}

export default App;
