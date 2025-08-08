// Exponential growth factors
const COST_GROWTH = 1.35;  // 35% increase per level
const MULTIPLIER_GROWTH = 1.05;  // 5% increase per level

// Reward configurations
export interface Reward {
  name: string;
  description: string;
  multiplier: number;
  duration?: number;  // in seconds, undefined means permanent
}

export interface Milestone {
  reward: string;
  effect: {
    type: 'autoTap' | 'coinMultiplier' | 'passiveIncome' | 'goldenLeaf' | 'specialization';
    value: number;
  };
}

// Base values for each upgrade type
export const BASE_VALUES = {
  branch: {
    cost: 250,
    multiplier: 1.1,
    name: 'Branch Expansion',
    description: 'Increase coin drop rate'
  },
  leaf: {
    cost: 500,
    multiplier: 1.15,
    name: 'Leaf Quality',
    description: 'Increase coin value'
  },
  root: {
    cost: 1000,
    multiplier: 1.2,
    name: 'Root Strength',
    description: 'Increase passive income'
  }
};

// Tapping rewards system
export const TAP_REWARDS: Reward[] = [
  { name: 'Quick Tap', description: 'Tap 3 times in 1 second', multiplier: 1.5, duration: 5 },
  { name: 'Combo Tap', description: 'Tap 10 times in 3 seconds', multiplier: 2, duration: 8 },
  { name: 'Golden Leaf', description: 'Random chance of 5x coins', multiplier: 5, duration: 1 },
  { name: 'Tree Spirit', description: 'Random blessing doubles passive income', multiplier: 2, duration: 30 }
];

// Milestone rewards with effects
export const MILESTONES: Record<number, Milestone> = {
  10: {
    reward: 'Unlock automatic tapping every 10 seconds',
    effect: { type: 'autoTap', value: 10 }  // Taps every 10 seconds
  },
  25: {
    reward: 'Unlock golden leaves (2x coin chance)',
    effect: { type: 'goldenLeaf', value: 2 }  // 2x chance of golden leaves
  },
  50: {
    reward: 'Unlock root system (passive income)',
    effect: { type: 'passiveIncome', value: 1.5 }  // 50% boost to passive income
  },
  100: {
    reward: 'Unlock branch specialization',
    effect: { type: 'coinMultiplier', value: 2 }  // 2x all coin gains
  },
  250: {
    reward: 'Unlock leaf mutations',
    effect: { type: 'specialization', value: 3 }  // Triple effect of leaf upgrades
  },
  500: {
    reward: 'Unlock root networks',
    effect: { type: 'passiveIncome', value: 3 }  // Triple passive income
  },
  1000: {
    reward: 'Unlock tree mastery',
    effect: { type: 'coinMultiplier', value: 5 }  // 5x all coin gains
  },
  2500: {
    reward: 'Unlock ancient growth',
    effect: { type: 'specialization', value: 10 }  // 10x all upgrade effects
  },
  5000: {
    reward: 'Unlock divine essence',
    effect: { type: 'coinMultiplier', value: 25 }  // 25x all coin gains
  },
  10000: {
    reward: 'Unlock tree ascension',
    effect: { type: 'specialization', value: 100 }  // 100x all effects
  }
};

// Generate progression table
export const generateProgressionTable = (level: number, activeRewards: Reward[] = []) => {
  const progression = {
    cost: Math.round(BASE_VALUES[level < 100 ? 'branch' : level < 1000 ? 'leaf' : 'root'].cost * Math.pow(COST_GROWTH, level)),
    multiplier: +(BASE_VALUES[level < 100 ? 'branch' : level < 1000 ? 'leaf' : 'root'].multiplier * Math.pow(MULTIPLIER_GROWTH, level)).toFixed(2),
    coinsPerTap: calculateCoinsPerTap(level, activeRewards),
    passiveIncome: calculatePassiveIncome(level, activeRewards),
    totalCoinsNeeded: calculateTotalCoinsNeeded(level)
  };

  return progression;
};

// Helper functions for calculations
function calculateCoinsPerTap(level: number, activeRewards: Reward[]): number {
  const baseRange = 1;
  const levelBonus = 1 + (level * 0.02);
  const exponentialBonus = Math.pow(1.005, level);
  
  // Apply reward multipliers
  const rewardMultiplier = activeRewards.reduce((mult, reward) => mult * reward.multiplier, 1);
  
  return +(baseRange * levelBonus * exponentialBonus * rewardMultiplier).toFixed(2);
}

function calculatePassiveIncome(level: number, activeRewards: Reward[]): number {
  if (level < 5) return 0;
  
  const basePassive = 0.05;
  const levelBonus = (level - 4) * 0.1;
  const exponentialBonus = Math.pow(1.01, level - 4);
  
  // Apply reward multipliers for passive income rewards
  const passiveRewardMultiplier = activeRewards
    .filter(reward => reward.name.includes('Spirit') || reward.name.includes('Root'))
    .reduce((mult, reward) => mult * reward.multiplier, 1);
  
  return +(basePassive * levelBonus * exponentialBonus * passiveRewardMultiplier).toFixed(2);
}

function calculateTotalCoinsNeeded(level: number): number {
  let total = 0;
  for (let i = 0; i < level; i++) {
    total += Math.round(BASE_VALUES[i < 100 ? 'branch' : i < 1000 ? 'leaf' : 'root'].cost * Math.pow(COST_GROWTH, i));
  }
  return total;
}

// Function to get upgrade info for a specific level
export const getUpgradeInfo = (type: keyof typeof BASE_VALUES, level: number) => {
  const baseValue = BASE_VALUES[type];
  return {
    cost: Math.round(baseValue.cost * Math.pow(COST_GROWTH, level)),
    multiplier: +(baseValue.multiplier * Math.pow(MULTIPLIER_GROWTH, level)).toFixed(2),
    name: baseValue.name,
    description: baseValue.description
  };
}; 