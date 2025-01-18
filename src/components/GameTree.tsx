import React, { useState } from 'react';
import './GameTree.css';

interface GameTreeProps {
  onTap: () => void;
  level: number;
}

const GameTree: React.FC<GameTreeProps> = ({ onTap, level }) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number }>>([]);

  const handleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    onTap();
    setIsAnimating(true);
    
    // Create coin particles
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const newParticles = Array.from({ length: 5 }, (_, i) => ({
      id: Date.now() + i,
      x: x + (Math.random() - 0.5) * 50,
      y: y + (Math.random() - 0.5) * 50
    }));
    
    setParticles(prev => [...prev, ...newParticles]);
    
    setTimeout(() => {
      setIsAnimating(false);
      setParticles(prev => prev.filter(p => p.id !== newParticles[0].id));
    }, 500);
  };

  return (
    <div className="game-tree-container">
      <div 
        className={`game-tree level-${level} ${isAnimating ? 'shake' : ''}`}
        onClick={handleTap}
      >
        <div className="tree-trunk"></div>
        <div className="tree-crown"></div>
        {particles.map(particle => (
          <div
            key={particle.id}
            className="coin-particle"
            style={{
              left: particle.x,
              top: particle.y
            }}
          >
            💰
          </div>
        ))}
      </div>
    </div>
  );
};

export default GameTree; 