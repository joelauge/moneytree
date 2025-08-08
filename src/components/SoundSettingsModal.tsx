import React from 'react';
import { useSoundSettings } from '../hooks/useSoundSettings';
import './SoundSettingsModal.css';

interface SoundSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SoundSettingsModal({ isOpen, onClose }: SoundSettingsModalProps) {
  const { settings, toggleCoinSounds, toggleEnvironmentSounds, resetToDefaults } = useSoundSettings();

  if (!isOpen) return null;

  return (
    <div className="sound-settings-overlay" onClick={onClose}>
      <div className="sound-settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sound-settings-header">
          <h3>Sound Settings</h3>
          <button className="sound-settings-close" onClick={onClose}>×</button>
        </div>
        
        <div className="sound-settings-content">
          <div className="sound-setting-item">
            <div className="sound-setting-info">
              <h4>Coin Sounds</h4>
              <p>Sounds when coins spawn and are collected</p>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.coinSounds}
                onChange={toggleCoinSounds}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="sound-setting-item">
            <div className="sound-setting-info">
              <h4>Environment Sounds</h4>
              <p>Background music and ambient sounds</p>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.environmentSounds}
                onChange={toggleEnvironmentSounds}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="sound-settings-actions">
            <button 
              className="reset-button"
              onClick={resetToDefaults}
            >
              Reset to Defaults
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
