import React from 'react';
import { Canvas } from '@react-three/fiber';
import Tree3D from './Tree3D';
import { TreeCustomizationOptions } from './TreeCustomization';

interface GameTreeProps {
  level: number;
  onClick: () => void;
  customization: TreeCustomizationOptions;
  onLeafBoostUpdate?: (timeLeft: number) => void;
}

export default function GameTree({ level, onClick, customization, onLeafBoostUpdate }: GameTreeProps) {
  return (
    <div style={{ width: '100%', height: '100%', background: 'transparent' }}>
      <Canvas
        style={{ background: 'transparent' }}
        gl={{ alpha: true }}
        shadows
      >
        <Tree3D 
          level={level} 
          onClick={onClick}
          customization={customization}
          onLeafBoostUpdate={onLeafBoostUpdate}
        />
      </Canvas>
    </div>
  );
} 