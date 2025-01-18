import React from 'react';
import './UpgradePanel.css';

interface UpgradePanelProps {
  coins: number;
  treeLevel: number;
  onUpgrade: (cost: number) => void;
}

const UpgradePanel: React.FC<UpgradePanelProps> = ({ coins, treeLevel, onUpgrade }) => {
  const upgrades = [
    {
      id: 'branches',
      name: 'Branch Expansion',
      description: 'Increase coin drop rate',
      cost: Math.floor(100 * Math.pow(1.5, treeLevel)),
      multiplier: 1.2
    },
    {
      id: 'leaves',
      name: 'Leaf Quality',
      description: 'Increase coin value',
      cost: Math.floor(150 * Math.pow(1.6, treeLevel)),
      multiplier: 1.3
    },
    {
      id: 'roots',
      name: 'Root Strength',
      description: 'Increase passive income',
      cost: Math.floor(200 * Math.pow(1.7, treeLevel)),
      multiplier: 1.4
    }
  ];

  return (
    <div className="upgrade-panel">
      <h2>Tree Upgrades</h2>
      <div className="upgrades-container">
        {upgrades.map(upgrade => (
          <div key={upgrade.id} className="upgrade-item">
            <div className="upgrade-info">
              <h3>{upgrade.name}</h3>
              <p>{upgrade.description}</p>
              <p>Cost: {upgrade.cost} coins</p>
              <p>Multiplier: x{upgrade.multiplier}</p>
            </div>
            <button
              onClick={() => onUpgrade(upgrade.cost)}
              disabled={coins < upgrade.cost}
              className={coins >= upgrade.cost ? 'available' : 'unavailable'}
            >
              Upgrade
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UpgradePanel; 