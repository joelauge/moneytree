import React, { useState } from 'react';
import { TreeCustomizationOptions } from '../game/components/TreeCustomization';
import '../styles/FTUE.css';
import oldManIcon from '../assets/oldman.png';
import boyIcon from '../assets/boy.png';
import saplingIcon from '../assets/storysapling.png';

interface FTUEProps {
  onComplete: () => void;
  onCustomizationChange: (options: TreeCustomizationOptions) => void;
}

interface StoryStep {
  id: string;
  speaker: 'grandpa' | 'boy' | 'narrator';
  content: string;
  icon?: string;
  position: 'left' | 'right' | 'center';
  showSapling?: boolean;
  isAction?: boolean;
}

const STORY_STEPS: StoryStep[] = [
  {
    id: 'intro',
    speaker: 'narrator',
    content: "One afternoon, as the sun cast long shadows through the window, a grandfather came to visit his grandson with something special to share...",
    position: 'center'
  },
  {
    id: 'grandpa-1',
    speaker: 'grandpa',
    content: "Grandson... I have a secret for you. I've never told anyone this secret. I have something to show you.",
    icon: oldManIcon,
    position: 'left'
  },
  {
    id: 'boy-1',
    speaker: 'boy',
    content: "*curiously watching as his grandfather pulls out a small plant pot*",
    icon: boyIcon,
    position: 'right'
  },
  {
    id: 'grandpa-2',
    speaker: 'grandpa',
    content: "*reveals a small, peculiar sapling*",
    icon: oldManIcon,
    position: 'left',
    showSapling: true
  },
  {
    id: 'boy-2',
    speaker: 'boy',
    content: "Uhm... a plant? I don't know anything about plants.",
    icon: boyIcon,
    position: 'right'
  },
  {
    id: 'grandpa-3',
    speaker: 'grandpa',
    content: "This is no ordinary plant. This is... a money tree.",
    icon: oldManIcon,
    position: 'left',
    showSapling: true
  },
  {
    id: 'boy-3',
    speaker: 'boy',
    content: "Grandpa. Should I call a doctor? Are you feeling ok?",
    icon: boyIcon,
    position: 'right'
  },
  {
    id: 'grandpa-4',
    speaker: 'grandpa',
    content: "I'm giving you this gift because I believe in you. If you take care of this tree every single day; if you treat it with care and attention, you'll be able to shake its leaves and collect enough money for the day.",
    icon: oldManIcon,
    position: 'left',
    showSapling: true
  },
  {
    id: 'boy-4',
    speaker: 'boy',
    content: "Really? Is that really true?",
    icon: boyIcon,
    position: 'right'
  },
  {
    id: 'grandpa-5',
    speaker: 'grandpa',
    content: "Yes Boy. And here's the real kicker... if you do it long enough, and make the tree strong enough, you can create saplings of your own to give to friends so they can get what they need every day. Now go. Make the tree strong. ",
    icon: oldManIcon,
    position: 'left',
    showSapling: true
  },
  {
    id: 'narrator-1',
    speaker: 'narrator',
    content: "And so begins your journey with your magical Money Tree...",
    position: 'center',
    isAction: true
  }
];

export default function FTUE({ onComplete, onCustomizationChange }: FTUEProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  const handleNext = () => {
    if (currentStep < STORY_STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      localStorage.setItem('ftueCompleted', 'true');
      setIsVisible(false);
      onComplete();
    }
  };

  const handleSkip = () => {
    localStorage.setItem('ftueCompleted', 'true');
    setIsVisible(false);
    onComplete();
  };

  if (!isVisible) return null;

  const step = STORY_STEPS[currentStep];

  return (
    <div className="ftue-overlay" onClick={handleNext}>
      <div className={`story-modal ${step.position} ${step.speaker}`} onClick={e => e.stopPropagation()}>
        {step.icon && (
          <img src={step.icon} alt={step.speaker} className="character-icon" />
        )}
        {step.showSapling && (
          <img src={saplingIcon} alt="sapling" className="sapling-icon" />
        )}
        <div className="dialog-content">
          <p>{step.content}</p>
        </div>
        {currentStep === 0 && (
          <button onClick={handleSkip} className="skip-button">
            Skip Story
          </button>
        )}
        <div className="click-hint">Click anywhere to continue...</div>
      </div>
    </div>
  );
} 