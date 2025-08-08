import React, { useState } from 'react';
import './TreeAvatarCreator.css';
import { TreeCustomizationOptions } from '../game/components/TreeCustomization';

interface TreeAvatarCreatorProps {
  onComplete: (customization: TreeCustomizationOptions) => void;
}

type TreeType = 'maple' | 'oak' | 'birch' | 'pine';

const TREE_CHOICES = [
  { 
    id: 'maple', 
    name: 'Maple Tree', 
    description: 'A beautiful maple tree with broad leaves',
    icon: '🍁',
    preview: '🌳'
  },
  { 
    id: 'oak', 
    name: 'Oak Tree', 
    description: 'A mighty oak tree with dense foliage',
    icon: '🌳',
    preview: '🌳'
  },
  { 
    id: 'birch', 
    name: 'Birch Tree', 
    description: 'A slender birch with delicate leaves',
    icon: '🌿',
    preview: '🌳'
  },
  { 
    id: 'pine', 
    name: 'Pine Tree', 
    description: 'A tall pine tree with evergreen needles',
    icon: '🌲',
    preview: '🌲'
  }
] as const;

const LEAF_COLORS = {
  'Forest Green': { color: '#228B22', icon: '🌿' },
  'Sage': { color: '#87AE73', icon: '🌱' },
  'Olive': { color: '#808000', icon: '🍃' },
  'Emerald': { color: '#50C878', icon: '💚' },
  'Pine': { color: '#2E8B57', icon: '🌲' },
  'Autumn Red': { color: '#8B0000', icon: '🍁' },
  'Golden Yellow': { color: '#DAA520', icon: '🍂' },
};

const TRUNK_COLORS = {
  'Dark Oak': { color: '#5C4033', icon: '🌳' },
  'Chestnut': { color: '#8B4513', icon: '🪵' },
  'Birch': { color: '#DEB887', icon: '🌿' },
  'Mahogany': { color: '#4A0404', icon: '🎄' },
  'Walnut': { color: '#773F1A', icon: '🌴' },
};

export function TreeAvatarCreator({ onComplete }: TreeAvatarCreatorProps) {
  const [selectedType, setSelectedType] = useState<TreeType>('oak');
  const [selectedLeafColor, setSelectedLeafColor] = useState('#228B22');
  const [selectedTrunkColor, setSelectedTrunkColor] = useState('#8B4513');
  const [step, setStep] = useState<'type' | 'colors' | 'confirmation'>('type');

  const handleComplete = () => {
    onComplete({
      treeType: selectedType,
      leafColor: selectedLeafColor,
      trunkColor: selectedTrunkColor
    });
  };

  const renderTreeTypeSelection = () => (
    <div className="avatar-creator-section">
      <h2 className="avatar-creator-title">Choose Your First Tree</h2>
      <p className="avatar-creator-description">
        Select the type of tree you want to grow. This will be your companion on your journey!
      </p>
      <div className="tree-choices">
        {TREE_CHOICES.map(tree => (
          <button
            key={tree.id}
            className={`tree-choice ${selectedType === tree.id ? 'selected' : ''}`}
            onClick={() => setSelectedType(tree.id as TreeType)}
          >
            <div className="tree-choice-preview">{tree.preview}</div>
            <div className="tree-choice-info">
              <div className="tree-choice-name">{tree.name}</div>
              <div className="tree-choice-description">{tree.description}</div>
            </div>
          </button>
        ))}
      </div>
      <button 
        className="avatar-creator-button"
        onClick={() => setStep('colors')}
      >
        Next: Choose Colors
      </button>
    </div>
  );

  const renderColorSelection = () => (
    <div className="avatar-creator-section">
      <h2 className="avatar-creator-title">Customize Your Tree</h2>
      <p className="avatar-creator-description">
        Make it uniquely yours by choosing the perfect colors
      </p>
      
      <div className="color-section">
        <h3>Leaf Color</h3>
        <div className="color-choices">
          {Object.entries(LEAF_COLORS).map(([name, { color, icon }]) => (
            <button
              key={name}
              className={`color-choice ${selectedLeafColor === color ? 'selected' : ''}`}
              style={{ background: color }}
              onClick={() => setSelectedLeafColor(color)}
              title={name}
            >
              <span className="color-choice-icon">{icon}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="color-section">
        <h3>Trunk Color</h3>
        <div className="color-choices">
          {Object.entries(TRUNK_COLORS).map(([name, { color, icon }]) => (
            <button
              key={name}
              className={`color-choice ${selectedTrunkColor === color ? 'selected' : ''}`}
              style={{ background: color }}
              onClick={() => setSelectedTrunkColor(color)}
              title={name}
            >
              <span className="color-choice-icon">{icon}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="avatar-creator-buttons">
        <button 
          className="avatar-creator-button secondary"
          onClick={() => setStep('type')}
        >
          Back
        </button>
        <button 
          className="avatar-creator-button"
          onClick={() => setStep('confirmation')}
        >
          Next: Preview
        </button>
      </div>
    </div>
  );

  const renderConfirmation = () => (
    <div className="avatar-creator-section">
      <h2 className="avatar-creator-title">Ready to Start Growing?</h2>
      <div className="tree-preview">
        {/* We could add a nice preview of their tree here */}
        <div className="selected-tree-preview">
          {TREE_CHOICES.find(t => t.id === selectedType)?.preview}
        </div>
      </div>
      <p className="confirmation-text">
        Your tree is ready to be planted! You can always customize it later in the game.
      </p>
      <div className="avatar-creator-buttons">
        <button 
          className="avatar-creator-button secondary"
          onClick={() => setStep('colors')}
        >
          Back
        </button>
        <button 
          className="avatar-creator-button"
          onClick={handleComplete}
        >
          Start Growing!
        </button>
      </div>
    </div>
  );

  return (
    <div className="tree-avatar-creator">
      {step === 'type' && renderTreeTypeSelection()}
      {step === 'colors' && renderColorSelection()}
      {step === 'confirmation' && renderConfirmation()}
    </div>
  );
} 