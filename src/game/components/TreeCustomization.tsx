import React, { useState } from 'react';
import './TreeCustomization.css';

export interface TreeCustomizationOptions {
  treeType: 'pine' | 'maple' | 'oak' | 'birch';
  leafColor: string;
  trunkColor: string;
}

type TreeType = 'maple' | 'oak' | 'birch' | 'pine';

interface TreeCustomizationProps {
  onClose: () => void;
  onCustomize: (options: TreeCustomizationOptions) => void;
  currentCustomization: TreeCustomizationOptions;
  coins: number;
  isInitialSetup?: boolean;
}

interface ColorOption {
  color: string;
  icon: string;
  cost: number;
}

interface ColorMap {
  [key: string]: ColorOption;
}

const LEAF_COLORS: ColorMap = {
  'Forest Green': { color: '#228B22', icon: '🌿', cost: 500 },
  'Sage': { color: '#87AE73', icon: '🌱', cost: 750 },
  'Olive': { color: '#808000', icon: '🍃', cost: 1000 },
  'Emerald': { color: '#50C878', icon: '💚', cost: 1500 },
  'Pine': { color: '#2E8B57', icon: '🌲', cost: 2000 },
  'Autumn Red': { color: '#8B0000', icon: '🍁', cost: 2500 },
  'Golden Yellow': { color: '#DAA520', icon: '🍂', cost: 3000 },
};

const TRUNK_COLORS: ColorMap = {
  'Dark Oak': { color: '#5C4033', icon: '🌳', cost: 500 },
  'Chestnut': { color: '#8B4513', icon: '🪵', cost: 750 },
  'Birch': { color: '#DEB887', icon: '🌿', cost: 1000 },
  'Mahogany': { color: '#4A0404', icon: '🎄', cost: 1500 },
  'Walnut': { color: '#773F1A', icon: '🌴', cost: 2000 },
};

export function TreeCustomization({ 
  onClose, 
  onCustomize, 
  currentCustomization, 
  coins,
  isInitialSetup = false 
}: TreeCustomizationProps) {
  const [selectedType, setSelectedType] = useState<TreeType>(currentCustomization.treeType);
  const [selectedColor, setSelectedColor] = useState(currentCustomization.leafColor);
  const [selectedTrunkColor, setSelectedTrunkColor] = useState(currentCustomization.trunkColor);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const treeTypes: Array<{
    id: TreeType;
    name: string;
    cost: number;
    description: string;
  }> = [
    { id: 'maple', name: 'Maple Tree', cost: 100, description: 'A beautiful maple tree with broad leaves' },
    { id: 'oak', name: 'Oak Tree', cost: 200, description: 'A mighty oak tree with dense foliage' },
    { id: 'birch', name: 'Birch Tree', cost: 300, description: 'A slender birch with delicate leaves' },
    { id: 'pine', name: 'Pine Tree', cost: 400, description: 'A tall pine tree with evergreen needles' },
  ];

  const canAfford = (cost: number) => {
    if (isInitialSetup) return true;
    return coins >= cost || selectedType === currentCustomization.treeType;
  };

  const handleConfirm = () => {
    onCustomize({
      treeType: selectedType,
      leafColor: selectedColor,
      trunkColor: selectedTrunkColor
    });
    onClose();
  };

  const renderConfirmationDialog = () => {
    return (
      <div className="modal-overlay" onClick={() => setShowConfirmation(false)}>
        <div className="modal-content confirmation-dialog" onClick={e => e.stopPropagation()}>
          <h3>Are you sure about your tree choice?</h3>
          <p>
            This is your last chance to change your tree type for free. 
            After this, changing your tree type will cost coins.
          </p>
          <div className="modal-actions">
            <button 
              className="modal-button primary"
              onClick={handleConfirm}
            >
              Yes, I'm Sure!
            </button>
            <button 
              className="modal-button secondary"
              onClick={() => setShowConfirmation(false)}
            >
              Let Me Think More
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="tree-customization" onClick={e => e.stopPropagation()}>
        <h2 className="customization-title">{isInitialSetup ? 'Choose Your First Tree' : 'Customize Your Tree'}</h2>
        <p className="modal-description">
          {isInitialSetup 
            ? 'Select the type of tree you want to grow. This will be your starting tree!' 
            : 'Customize your tree\'s appearance'}
        </p>

        <div className="customization-section">
          <h3><span className="section-icon">🌳</span>Tree Type</h3>
          <div className="tree-type-buttons">
            {treeTypes.map(tree => (
              <button
                key={tree.id}
                className={`tree-type-button ${selectedType === tree.id ? 'selected' : ''} 
                  ${!canAfford(tree.cost) ? 'disabled' : ''}`}
                onClick={() => canAfford(tree.cost) && setSelectedType(tree.id)}
                disabled={!canAfford(tree.cost)}
              >
                <div className="tree-icon">{tree.id === 'pine' ? '🌲' : '🌳'}</div>
                <div className="tree-info">
                  <div className="tree-name">{tree.name}</div>
                  <div className="tree-description">{tree.description}</div>
                  {!isInitialSetup && (
                    <div className="tree-cost">
                      {tree.id === currentCustomization.treeType ? 'Current' : `${tree.cost} coins`}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="customization-section">
          <h3><span className="section-icon">🎨</span>Leaf Color</h3>
          <div className="color-options">
            {Object.entries(LEAF_COLORS).map(([name, option]) => (
              <button
                key={name}
                className={`color-button ${selectedColor === option.color ? 'selected' : ''} 
                  ${!canAfford(option.cost) ? 'disabled' : ''}`}
                style={{ background: option.color }}
                onClick={() => canAfford(option.cost) && setSelectedColor(option.color)}
                disabled={!canAfford(option.cost)}
                title={name}
              >
                <span className="color-icon">{option.icon}</span>
                {!isInitialSetup && <span className="color-cost">{option.cost} coins</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="customization-section">
          <h3><span className="section-icon">🪵</span>Trunk Color</h3>
          <div className="color-options">
            {Object.entries(TRUNK_COLORS).map(([name, option]) => (
              <button
                key={name}
                className={`color-button ${selectedTrunkColor === option.color ? 'selected' : ''} 
                  ${!canAfford(option.cost) ? 'disabled' : ''}`}
                style={{ background: option.color }}
                onClick={() => canAfford(option.cost) && setSelectedTrunkColor(option.color)}
                disabled={!canAfford(option.cost)}
                title={name}
              >
                <span className="color-icon">{option.icon}</span>
                {!isInitialSetup && <span className="color-cost">{option.cost} coins</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button 
            className="modal-button primary" 
            onClick={() => {
              if (isInitialSetup) {
                setShowConfirmation(true);
              } else {
                handleConfirm();
              }
            }}
          >
            {isInitialSetup ? 'Start Growing!' : 'Apply Changes'}
          </button>
          {!isInitialSetup && (
            <button className="modal-button secondary" onClick={onClose}>
              Cancel
            </button>
          )}
        </div>
      </div>
      {showConfirmation && renderConfirmationDialog()}
    </div>
  );
} 