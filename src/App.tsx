import React, { useState, useEffect, useMemo, useCallback } from 'react';
import './utils/buffer'; // Import Buffer polyfill before TON-related imports
import { Canvas } from '@react-three/fiber';
import './App.css';
import GameTree from './components/Tree3D';
import { TreeCustomization, TreeCustomizationOptions } from './game/components/TreeCustomization';
import Modal from './components/Modal';
import FTUE from './components/FTUE';
import LoadingScreen from './components/LoadingScreen';
import hudCoinImage from './game/assets/hudcoin.png';
import { ReactComponent as TonWalletIcon } from './game/assets/ton_symbol.svg';
import { useTonConnectUI, THEME } from '@tonconnect/ui-react';
import { ConditionalWalletButton } from './components/ConditionalWalletButton';
import { isInTelegramWebApp } from './utils/telegramUtils';
import { useTelegramNativeWallet } from './hooks/useTelegramNativeWallet';
import { useLeefs } from './hooks/useLeefs';
import { NetworkIndicator } from './components/NetworkIndicator';
import { useTonBalance } from './hooks/useTonBalance';
import { LeefsService } from './game/services/LeefsService';
import { fromNano } from './utils/fromNano';
import { saveGame, loadGame, migrateLegacySaveData } from './game/utils/saveSystem';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/ToastProvider';
import { OfflineIndicator } from './hooks/useOfflineDetection';
import { toast } from 'react-hot-toast';
import { toastMessages } from './components/ToastProvider';
import { SoundSettingsModal } from './components/SoundSettingsModal';
import { useSoundSettings } from './hooks/useSoundSettings';

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [coins, setCoins] = useState(0);
  const [level, setLevel] = useState(1);
  const [branchLevel, setBranchLevel] = useState(0);
  const [leafLevel, setLeafLevel] = useState(0);
  const [rootLevel, setRootLevel] = useState(0);
  const [tapBoostUntil, setTapBoostUntil] = useState<number>(0);
  const [transitionPhase, setTransitionPhase] = useState<'none' | 'fadeOut1' | 'rotate' | 'fadeOut2' | 'normal'>('none');
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isWalletPanelOpen, setIsWalletPanelOpen] = useState(false);
  const [treeCustomization, setTreeCustomization] = useState<TreeCustomizationOptions>({
    treeType: 'oak',
    leafColor: '#228B22', // Forest Green
    trunkColor: '#8B4513', // Chestnut
  });
  const [showFTUE, setShowFTUE] = useState(true);
  const [isConverting, setIsConverting] = useState(false);
  const [tonConnectUI] = useTonConnectUI();
  const { connected } = tonConnectUI;
  
  // Use Telegram native wallet when in Telegram Web App
  const telegramWallet = useTelegramNativeWallet();
  const inTelegram = isInTelegramWebApp();
  
  // Use the appropriate wallet based on environment
  const activeWallet = inTelegram ? telegramWallet : { 
    isConnected: connected, 
    address: tonConnectUI.account?.address,
    balance: '0',
    isLoading: false
  };
  
  const walletAddress = activeWallet.address || '';
  const isWalletConnected = activeWallet.isConnected;
  const { balance: leefsBalance, convertCoinsToLeefs, isLoading: isLeefsLoading, mintInitialTokens } = useLeefs();
  const { balance: tonBalance, isLoading: tonBalanceLoading } = useTonBalance(tonConnectUI);
  const leefsService = useMemo(() => new LeefsService(tonConnectUI), [tonConnectUI]);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [showingConversionCalc, setShowingConversionCalc] = useState(false);
  const [mintAmount, setMintAmount] = useState<number>(100);
  const [isSoundSettingsOpen, setIsSoundSettingsOpen] = useState(false);
  const { settings } = useSoundSettings();
  


  useEffect(() => {
    const ftueCompleted = localStorage.getItem('ftueCompleted');
    if (ftueCompleted) {
      setShowFTUE(false);
    }
  }, []);

  useEffect(() => {
    // Simulate loading progress
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 0.1;
      if (progress > 1) {
        progress = 1;
        clearInterval(interval);
        setTimeout(() => setIsLoading(false), 500);
      }
      setLoadingProgress(progress);
    }, 100);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Configure TonConnect UI
    tonConnectUI.uiOptions = {
      uiPreferences: {
        theme: THEME.DARK,
        borderRadius: 's'
      },
      actionsConfiguration: {
        modals: ['before', 'success', 'error'] // Only show essential modals
      },
      language: 'en'
    };
  }, [tonConnectUI]);

  // Load saved game data when wallet connects or on initial mount
  useEffect(() => {
    try {
      const walletAddress = activeWallet.address;
      const savedData = loadGame(walletAddress);
      
      if (savedData) {
        console.log('Loading saved game:', savedData);
        setCoins(savedData.coins || 0);
        setLevel(savedData.level || 1);
        setBranchLevel((savedData as any).branchLevel ?? 0);
        setLeafLevel((savedData as any).leafLevel ?? 0);
        setRootLevel((savedData as any).rootLevel ?? 0);
        setTreeCustomization(savedData.treeCustomization || {
          treeType: 'oak',
          leafColor: '#228B22',
          trunkColor: '#8B4513',
        });
        
        // Notify user that their progress was loaded
        if (walletAddress) {
          toast.success(`Welcome back! Your progress has been loaded. (Level ${savedData.level}, ${savedData.coins} coins)`);
        }
      } else if (walletAddress && !inTelegram) {
        // Try to migrate legacy save data if no wallet-specific save found
        const migrated = migrateLegacySaveData(walletAddress);
        if (migrated) {
          // Reload the migrated data
          const migratedData = loadGame(walletAddress);
          if (migratedData) {
            console.log('Loading migrated game data:', migratedData);
            setCoins(migratedData.coins || 0);
            setLevel(migratedData.level || 1);
            setTreeCustomization(migratedData.treeCustomization || {
              treeType: 'oak',
              leafColor: '#228B22',
              trunkColor: '#8B4513',
            });
            toast.success(`Legacy save data migrated! Welcome back! (Level ${migratedData.level}, ${migratedData.coins} coins)`);
          }
        } else {
          // New wallet connection
          toast.success('Wallet connected! Your progress will be automatically saved.');
        }
      }
    } catch (error) {
      console.error('Error loading saved game:', error);
    }
  }, [activeWallet.address]); // Re-run when wallet address changes

  // Save game data whenever important state changes
  useEffect(() => {
    try {
      const walletAddress = activeWallet.address;
      console.log('Saving game state...', walletAddress ? `for wallet: ${walletAddress}` : 'without wallet');
      const gameState = {
        coins,
        level,
        branchLevel,
        leafLevel,
        rootLevel,
        treeCustomization,
        lastSaved: Date.now()
      };
      saveGame(gameState, walletAddress);
    } catch (error) {
      console.error('Error saving game:', error);
    }
  }, [coins, level, branchLevel, leafLevel, rootLevel, treeCustomization, activeWallet.address]);

  // Add auto-save on page visibility change and beforeunload
  useEffect(() => {
    const saveCurrentState = () => {
      try {
        const walletAddress = activeWallet.address;
        console.log('Auto-saving game state...', walletAddress ? `for wallet: ${walletAddress}` : 'without wallet');
        const gameState = {
          coins,
          level,
          branchLevel,
          leafLevel,
          rootLevel,
          treeCustomization,
          lastSaved: Date.now()
        };
        saveGame(gameState, walletAddress);
      } catch (error) {
        console.error('Error auto-saving game:', error);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        saveCurrentState();
      }
    };

    const handleBeforeUnload = () => {
      saveCurrentState();
    };

    // Add event listeners
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    // Also save periodically every minute as a backup
    const intervalId = setInterval(saveCurrentState, 60000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      clearInterval(intervalId);
    };
  }, [coins, level, branchLevel, leafLevel, rootLevel, treeCustomization, activeWallet.address]);

  const handleTap = () => {
    const baseCoins = 1;
    const exp = Math.pow(1.08, Math.max(0, level - 1));
    const tapMultiplier = 1 + branchLevel * 0.10;
    const valueMultiplier = 1 + leafLevel * 0.15;
    const boostMultiplier = Date.now() < tapBoostUntil ? 2 : 1;
    const earnedCoins = Math.floor(baseCoins * exp * tapMultiplier * valueMultiplier * boostMultiplier);
    setCoins(prev => prev + earnedCoins);
  };

  const handleUpgrade = (cost: number, type: string) => {
    if (coins >= cost) {
      handleCoinsSpent(cost);
      // Increment specific upgrade track and visual level
      if (type === 'Branch Expansion') setBranchLevel(n => n + 1);
      if (type === 'Leaf Quality') setLeafLevel(n => n + 1);
      if (type === 'Root Strength') setRootLevel(n => n + 1);
      setLevel(prev => prev + 1);
    }
  };

  const getUpgradeCost = (basePrice: number) => {
    // Softer exponential scaling
    const scaleFactor = 1.18;
    return Math.floor(basePrice * Math.pow(scaleFactor, level));
  };

  const upgrades = [
    {
      name: 'Branch Expansion',
      description: 'Grow larger branches to increase coin drop rate by 20%. Each level increases the effect by 10%.',
      icon: '🌿',
      baseCost: 100,
      effect: `Current: +${(branchLevel * 10)}% → Next: +${(branchLevel + 1) * 10}%`
    },
    {
      name: 'Leaf Quality',
      description: 'Enhance leaves to boost coin value by 25%. Each level increases the effect by 15%.',
      icon: '🍃',
      baseCost: 150,
      effect: `Current: +${(leafLevel * 15)}% → Next: +${(leafLevel + 1) * 15}%`
    },
    {
      name: 'Root Strength',
      description: 'Strengthen roots to improve passive income by 30%. Each level increases the effect by 20%.',
      icon: '🌱',
      baseCost: 200,
      effect: `Current: +${(rootLevel * 20)}% → Next: +${(rootLevel + 1) * 20}%`
    },
  ];

  // Idle income based on Root Strength
  const idlePerSec = rootLevel * 0.2; // 0.2 coin/s per level
  useEffect(() => {
    if (idlePerSec <= 0) return;
    const id = setInterval(() => {
      setCoins(c => c + idlePerSec);
    }, 1000);
    return () => clearInterval(id);
  }, [idlePerSec]);

  // Milestone rewards: every 5 levels → 30s x2 tap boost + small coin grant
  useEffect(() => {
    if (level > 0 && level % 5 === 0) {
      setTapBoostUntil(Date.now() + 30_000);
      // 5% of cheapest next upgrade cost as bonus
      const costs = [100, 150, 200].map(getUpgradeCost);
      const bonus = Math.floor(Math.min(...costs) * 0.05);
      if (bonus > 0) setCoins(c => c + bonus);
      toast.success('Milestone reached! x2 taps for 30s and a coin bonus awarded.');
    }
  }, [level]);

  // Orchestrate level-up transition phases when level changes
  const prevLevelRef = React.useRef(level);
  useEffect(() => {
    if (level > prevLevelRef.current) {
      // Subtle but noticeable sequence: fade to white -> rotate -> fade to white -> normal
      setTransitionPhase('fadeOut1');
      const t1 = setTimeout(() => setTransitionPhase('rotate'), 250); // quick fade
      const t2 = setTimeout(() => setTransitionPhase('fadeOut2'), 1600); // rotate about 1.35s
      const t3 = setTimeout(() => setTransitionPhase('normal'), 1900);
      prevLevelRef.current = level;
      return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }
  }, [level]);

  const handleCustomizationChange = (newCustomization: typeof treeCustomization) => {
    setTreeCustomization(newCustomization);
  };

  const handleCoinsSpent = useCallback((amount: number) => {
    setCoins(prevCoins => Math.max(0, prevCoins - amount));
  }, []);

  const handleFTUEComplete = () => {
    setShowFTUE(false);
    // Show customization modal after FTUE
    setIsCustomizing(true);
  };

  const handleWalletClick = async () => {
    try {
      if (!isWalletConnected) {
        // Show modal with connection options
        setShowConnectModal(true);
        toast.loading(toastMessages.info.connectingWallet, { id: 'connecting-wallet' });
        // Let the TonConnect button handle the connection
      } else {
        setIsWalletPanelOpen(!isWalletPanelOpen);
      }
    } catch (error) {
      console.error('Wallet connection error:', error);
      setShowConnectModal(false);
      toast.error(toastMessages.error.walletConnectionFailed, { id: 'wallet-connection-error' });
    }
  };

  // Handle wallet disconnect - save current state and reset game
  const handleWalletDisconnect = async () => {
    try {
      // Save current state before disconnecting (if wallet is connected)
      const walletAddress = activeWallet.address;
      if (walletAddress) {
        const gameState = {
          coins,
          level,
          treeCustomization,
          lastSaved: Date.now()
        };
        saveGame(gameState, walletAddress);
        console.log(`Game state saved before disconnect for wallet: ${walletAddress}`);
      }
      
      if (inTelegram) {
        telegramWallet.disconnect();
      } else {
        await tonConnectUI.disconnect();
      }
      setIsWalletPanelOpen(false);
      
      // Reset game state to defaults (user can reconnect to load their save)
      setCoins(0);
      setLevel(1);
      setTreeCustomization({
        treeType: 'oak',
        leafColor: '#228B22',
        trunkColor: '#8B4513',
      });
      
      toast.success('Wallet disconnected. Connect again to load your saved progress.');
    } catch (error) {
      console.error('Error disconnecting wallet:', error);
      toast.error('Failed to disconnect wallet');
    }
  };

  const fetchLeefsBalance = useCallback(async () => {
    if (!isWalletConnected || !tonConnectUI.wallet) return;
    
    // Ensure wallet is connected and has an address
    const address = tonConnectUI.account?.address;
    if (!address) return;
    
    try {
      await leefsService.getBalance(address);
      // Refresh balance through the hook
      if (convertCoinsToLeefs) {
        await convertCoinsToLeefs(0); // Trigger a balance refresh
      }
    } catch (error) {
      console.error('Error fetching LEEFS balance:', error);
    }
  }, [isWalletConnected, tonConnectUI.wallet, leefsService, convertCoinsToLeefs, tonConnectUI.account]);

  const handleConvertToLeefs = async () => {
    if (coins < 100) return;
    const coinsToSpend = Math.min(coins, 100);
    handleCoinsSpent(coinsToSpend);
    
    try {
      setIsConverting(true);
      toast.loading(toastMessages.info.convertingCoins, { id: 'converting-coins' });
      const success = await leefsService.convertCoinsToLeefs(coinsToSpend);
      if (success) {
        setCoins(0);
        await fetchLeefsBalance();
        toast.success(toastMessages.success.coinsConverted, { id: 'coins-converted' });
      } else {
        toast.error(toastMessages.error.conversionFailed, { id: 'conversion-failed' });
      }
    } catch (error) {
      console.error('Failed to convert coins:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to convert coins to LEEFS', { 
        id: 'conversion-error' 
      });
    } finally {
      setIsConverting(false);
      toast.dismiss('converting-coins');
    }
  };

  const handleMintLeefs = async () => {
    if (!isWalletConnected) {
      setShowConnectModal(true);
      return;
    }
    
    try {
      toast.loading(`Minting ${mintAmount} LEEFS...`, { id: 'minting-leefs' });
      const success = await mintInitialTokens(BigInt(mintAmount));
      if (success) {
        console.log(`Successfully minted ${mintAmount} LEEFS`);
        toast.success(`Successfully minted ${mintAmount} LEEFS!`, { id: 'leefs-minted' });
      } else {
        toast.error('Failed to mint LEEFS. Please try again.', { id: 'mint-failed' });
      }
    } catch (error) {
      console.error('Error minting LEEFS:', error);
      toast.error('Error minting LEEFS. Please try again.', { id: 'mint-error' });
    } finally {
      toast.dismiss('minting-leefs');
    }
  };

  // Only render the connect UI if not connected
  if (!isWalletConnected) {
    return (
      <ErrorBoundary>
        <ToastProvider />
        <OfflineIndicator />
        <div className="connect-wallet">
          <div className="connect-wallet-content">
            <h2>Welcome to MoneyTree</h2>
            <p>{inTelegram ? 'Your Telegram wallet will be used automatically' : 'Connect your TON wallet to start playing'}</p>
            <ConditionalWalletButton />
            {showConnectModal && (
              <div className="connect-modal">
                <button className="close-button" onClick={() => setShowConnectModal(false)}>×</button>
              </div>
            )}
          </div>
        </div>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <ToastProvider />
      <OfflineIndicator />
      <NetworkIndicator 
        network={leefsService.network}
        isConnected={isWalletConnected}
        tonBalance={tonBalance && !tonBalanceLoading ? fromNano(tonBalance) : undefined}
        walletAddress={walletAddress}
      />
      {isWalletConnected && (
        <div className={`wallet-panel ${isWalletPanelOpen ? 'visible' : ''}`}>
          <div className="wallet-panel-header">
            <h3>Wallet</h3>
            <button className="wallet-panel-close" onClick={() => setIsWalletPanelOpen(false)}>×</button>
          </div>
          <div className="wallet-info">
            <div className="wallet-address-container">
              <div>Address:</div>
              <div>{walletAddress}</div>
            </div>
            <div className="wallet-balance-info">
              <div>Balance:</div>
              <div>{tonBalance && !tonBalanceLoading ? fromNano(tonBalance) : '0.00'} TON</div>
            </div>
            <button 
              className="disconnect-button"
              onClick={handleWalletDisconnect}
            >
              Disconnect Wallet
            </button>
          </div>
          <div className="mint-section">
            <h4>Mint LEEFS</h4>
            <div className="mint-controls">
              <input
                type="number"
                value={mintAmount}
                onChange={(e) => setMintAmount(Math.max(0, parseInt(e.target.value) || 0))}
                min="0"
                step="100"
              />
              <button 
                onClick={handleMintLeefs}
                disabled={isLeefsLoading || !isWalletConnected}
              >
                Mint LEEFS
              </button>
            </div>
          </div>
        </div>
      )}
      {isLoading ? (
        <LoadingScreen progress={loadingProgress} />
      ) : (
        <div className="app" style={{
          background: 'linear-gradient(180deg, #2D1B2E 0%, #3D2A3E 100%)',
          minHeight: '100vh',
          width: '100%',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div className="game-view">
            <div className="stats">
              <div className="coins">
                <img src={hudCoinImage} alt="coin" className="hud-coin" />
                {Number.isInteger(coins) ? coins.toString() : coins.toFixed(2)}
              </div>
              <div className="leefs-counter">
                <span>🍃 {leefsBalance}</span>
                <span>LEEFS</span>
                {coins >= 100 && (
                  <div className="convert-section">
                    {showingConversionCalc ? (
                      <div className="conversion-preview">
                        {coins} coins ➔ {(coins / 1000).toFixed(3)} LEEFS
                        <button 
                          className="dismiss-preview" 
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowingConversionCalc(false);
                          }}
                          title="Back"
                        >
                          ×
                        </button>
                      </div>
                    ) : (
                      <button 
                        className="convert-button" 
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowingConversionCalc(true);
                        }}
                        disabled={isConverting || isLeefsLoading}
                      >
                        Convert
                      </button>
                    )}
                    {showingConversionCalc && (
                      <button 
                        className="convert-button confirm-convert" 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleConvertToLeefs();
                          setShowingConversionCalc(false);
                        }}
                        disabled={isConverting || isLeefsLoading}
                      >
                        {isConverting ? 'Converting...' : 'Confirm Convert'}
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="level">
                🌳 Level {level}
              </div>
            </div>
            <button 
              className="customize-button" 
              onClick={() => setIsCustomizing(true)} 
              title="Customize Tree"
            >
              🎨
            </button>
            <button 
              className="help-button" 
              onClick={() => setIsHelpOpen(true)}
              title="Help"
            >
              ❔
            </button>
            <button 
              className={`wallet-button ${connected ? 'connected' : ''}`}
              onClick={handleWalletClick}
              title={connected ? 'Disconnect Wallet' : 'Connect TON Wallet'}
            >
              <TonWalletIcon />
            </button>
            <button 
              className="sound-settings-button" 
              onClick={() => setIsSoundSettingsOpen(true)}
              title="Sound Settings"
            >
              {settings.coinSounds || settings.environmentSounds ? '🔊' : '🔇'}
            </button>
            <Canvas shadows>
              <GameTree
                level={level}
                onClick={handleTap}
                customization={treeCustomization}
                transitionMode={transitionPhase === 'rotate' ? 'rotate' : 'none'}
              />
            </Canvas>
            {/* White overlay fades */}
            <div
              style={{
                position: 'fixed',
                inset: 0,
                background: '#fff',
                pointerEvents: 'none',
                opacity: transitionPhase === 'fadeOut1' || transitionPhase === 'fadeOut2' ? 1 : 0,
                transition: 'opacity 250ms ease',
                zIndex: 9999
              }}
            />
            {isCustomizing && (
              <Modal onClose={() => setIsCustomizing(false)}>
                <TreeCustomization
                  onClose={() => setIsCustomizing(false)}
                  onCustomize={handleCustomizationChange}
                  currentCustomization={treeCustomization}
                  coins={coins}
                  isInitialSetup={showFTUE}
                />
              </Modal>
            )}
            {isHelpOpen && (
              <div className="modal-overlay" onClick={() => setIsHelpOpen(false)}>
                <div className="modal-content" onClick={e => e.stopPropagation()}>
                  <button className="close-button" onClick={() => setIsHelpOpen(false)}>✕</button>
                  <h2>How to Play</h2>
                  <div className="help-section">
                    <h3>Basic Controls</h3>
                    <p>• Click the tree to collect coins</p>
                    <p>• Use coins to purchase upgrades</p>
                    <p>• Customize your tree's appearance with the 🎨 button</p>
                  </div>
                  <div className="help-section">
                    <h3>Upgrades</h3>
                    <p>• Branch Expansion: Grow larger branches to increase coin drop rate by 20%. Each level increases the effect by 10%.</p>
                    <p>• Leaf Quality: Enhance leaves to boost coin value by 25%. Each level increases the effect by 15%.</p>
                    <p>• Root Strength: Strengthen roots to improve passive income by 30%. Each level increases the effect by 20%.</p>
                  </div>
                </div>
              </div>
            )}
            {isSoundSettingsOpen && (
              <SoundSettingsModal
                isOpen={isSoundSettingsOpen}
                onClose={() => setIsSoundSettingsOpen(false)}
              />
            )}
          </div>
          <div className="upgrades-container">
            {upgrades.map(upgrade => {
              const cost = getUpgradeCost(upgrade.baseCost);
              return (
                <button
                  key={upgrade.name}
                  className="upgrade-button"
                  onClick={() => handleUpgrade(cost, upgrade.name)}
                  disabled={coins < cost}
                >
                  <div className="upgrade-icon">{upgrade.icon}</div>
                  <div className="upgrade-info">
                    <div className="upgrade-name">{upgrade.name}</div>
                    <div className="upgrade-description">{upgrade.description}</div>
                    <div className="upgrade-effect">{upgrade.effect}</div>
                    <div className="upgrade-cost">
                      <img src={hudCoinImage} alt="coins" /> {cost}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          {showFTUE && (
            <FTUE
              onComplete={handleFTUEComplete}
              onCustomizationChange={handleCustomizationChange}
            />
          )}
        </div>
      )}
    </ErrorBoundary>
  );
}
