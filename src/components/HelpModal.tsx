import React from 'react';
import { TAP_REWARDS, BASE_VALUES, MILESTONES } from '../game/gameConfig';
import './HelpModal.css';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HelpModal({ isOpen, onClose }: HelpModalProps) {
  if (!isOpen) return null;

  return (
    <div className="help-modal-overlay" onClick={onClose}>
      <div className="help-modal-content" onClick={e => e.stopPropagation()}>
        <button className="help-modal-close" onClick={onClose}>×</button>
        
        <h2>Money Tree Guide</h2>
        
        <section>
          <h3>🎯 Active Bonuses</h3>
          <div className="help-grid">
            {TAP_REWARDS.map(reward => (
              <div key={reward.name} className="help-item">
                <div className="help-icon">
                  {reward.name === 'Quick Tap' && '⚡'}
                  {reward.name === 'Combo Tap' && '🔥'}
                  {reward.name === 'Golden Leaf' && '🍁'}
                  {reward.name === 'Tree Spirit' && '✨'}
                </div>
                <div>
                  <h4>{reward.name}</h4>
                  <p>{reward.description}</p>
                  <p className="help-detail">
                    {reward.multiplier}x multiplier for {reward.duration}s
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3>🌳 Upgrades</h3>
          <div className="help-grid">
            {Object.entries(BASE_VALUES).map(([key, value]) => (
              <div key={key} className="help-item">
                <h4>{value.name}</h4>
                <p>{value.description}</p>
                <p className="help-detail">
                  Base multiplier: {value.multiplier}x
                  <br />
                  Starting cost: {value.cost} coins
                </p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3>🏆 Milestones</h3>
          <div className="help-grid milestone-grid">
            {Object.entries(MILESTONES).map(([level, milestone]) => (
              <div key={level} className="help-item">
                <h4>Level {level}</h4>
                <p>{milestone.reward}</p>
                <p className="help-detail">
                  {milestone.effect.type === 'autoTap' && `Auto-taps every ${milestone.effect.value} seconds`}
                  {milestone.effect.type === 'coinMultiplier' && `${milestone.effect.value}x coin multiplier`}
                  {milestone.effect.type === 'passiveIncome' && `${milestone.effect.value}x passive income`}
                  {milestone.effect.type === 'goldenLeaf' && `${milestone.effect.value}x golden leaf chance`}
                  {milestone.effect.type === 'specialization' && `${milestone.effect.value}x upgrade effects`}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
} 