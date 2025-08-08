import React, { useRef, useState, useEffect, useCallback, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { TreeCustomizationOptions } from './TreeCustomization';
import { ThreeEvent } from '@react-three/fiber';
import { useGLTFModel, ModelLoader } from '../utils/modelLoader';
import yard1 from '../assets/yard1.mp3';
import coin1 from '../assets/coin1.mp3';
import coin2 from '../assets/coin2.mp3';
import coin3 from '../assets/coin3.mp3';
import leaf1 from '../assets/leaf1.mp3';
import leaf2 from '../assets/leaf2.mp3';
import coincollect1 from '../assets/coincollect1.mp3';
import coincollect2 from '../assets/coincollect2.mp3';

interface Tree3DProps {
  level: number;
  onClick: () => void;
  customization: TreeCustomizationOptions;
  coinsCollected?: number;  // Add to track total coins collected
  onBonusActivated?: (type: 'multiplier' | 'autoCollect' | 'fastGrow') => void;  // Callback for bonus activation
  onLeafBoostUpdate?: (timeLeft: number) => void;  // Add callback for leaf boost updates
}

interface Collectible {
  id: number;
  type: 'coin' | 'leaf';  // Add more types as needed
  position: Vec3;
  velocity: Vec3;
  rotation: number;
  tilt: number;
  scale: number;
  isCollecting: boolean;
  stoppedTime: number;
  collectionStartTime: number;
  initialPosition: Vec3;
  targetPosition: Vec3;
  color?: string;  // For leaves
  spawnTime: number;  // Add spawn time tracking
  opacity?: number;  // Add opacity property
  animationType?: 'collect' | 'timeout';  // Add this field
  castShadow?: boolean;  // Add this property
}

interface LeafData {
  position: [number, number, number];
  scale: [number, number, number];
  rotation: [number, number, number];
  color: THREE.Color;
}

interface GroundDecoration {
  type: 'rock' | 'grass';
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  radius: number;  // Add radius for collision detection
}

// Add branch data interface
interface BranchData {
  position: [number, number, number];
  scale: [number, number, number];
  rotation: [number, number, number];
}

// Add shake animation state
interface ShakeState {
  startTime: number;
  intensity: number;
}

// Add growth animation state
interface GrowthBounceState {
  startTime: number;
  intensity: number;
}

// Add spin animation state
interface SpinState {
  startTime: number;
  totalRotation: number;
  duration: number;
}

// Add a constant for physics settings
const PHYSICS = {
  GRAVITY: 9.81 * 4,
  AIR_RESISTANCE: 0.1,
  RESTITUTION: 0.3,
  STATIC_FRICTION: 6.0,
  ROLLING_FRICTION: 5.0,
  FRICTION_THRESHOLD: 2.0,
  STOP_THRESHOLD: 1.5,
  COIN_RADIUS: 0.25,
  COIN_HEIGHT: 0.15,
  COLLECTION_DURATION: 2.0,  // Increased from 0.5 to 1.0 seconds
  COLLECTION_EASING: 2,
  COLLECTION_ROTATION_SPEED: 5,
  ANGULAR_DAMPING: 0.7,
  COIN_MASS: 5,
  COLLISION_THRESHOLD: 0.01,
  TIPPING_TORQUE: 5.0,
  GROUND_NORMAL: [0, 1, 0] as Vec3,
  AUTO_COLLECT_DELAY: 2.5,
  GROUND_OFFSET: 0.15,
  MAX_LIFETIME: 10.0,
  COLLECTION_RADIUS: 15.0,
  MIN_VALID_HEIGHT: -10,  // Minimum valid height before forcing collection
  MAX_VALID_DISTANCE: 30, // Maximum valid distance from center before forcing collection
  STUCK_VELOCITY_THRESHOLD: 0.01,  // Velocity threshold for detecting stuck coins
  STUCK_TIME_THRESHOLD: 3.0,  // Time threshold for detecting stuck coins
  COLLISION_RADIUS: 0.1,  // Radius for collision detection
};

// Add type for physics vectors
type Vec3 = [number, number, number];

interface PhysicsCollision {
  a: number;
  b: number;
  normal: Vec3;
  depth: number;
  impactSpeed: number;  // Added for collision response
}

// Add new interfaces for bonus icons
interface BonusIcon {
  id: string;
  type: 'multiplier' | 'autoCollect' | 'fastGrow';
  position: [number, number, number];
  rotation: number;
  scale: number;
  active: boolean;
  startTime: number;
  duration: number;
  description: string;
}

// Add leaf boost state
interface LeafBoostState {
  active: boolean;
  startTime: number;
  duration: number;
}

// Add base height constant for leaf positioning
const BASE_TREE_HEIGHT = 2.0;

// Add leaf geometry creation before the Tree3D component
const createLeafGeometry = () => {
  const geometry = new THREE.BufferGeometry();
  
  // Define vertices for a leaf shape (low-poly style)
  const vertices = new Float32Array([
    // Leaf blade - main triangles
    0, 0, 0,      // Center base
    -0.5, 0.3, 0, // Left mid
    0, 1, 0,      // Tip
    
    0, 0, 0,      // Center base
    0.5, 0.3, 0,  // Right mid
    0, 1, 0,      // Tip
    
    // Add some depth/variation
    0, 0, 0.1,    // Center base raised
    -0.5, 0.3, 0, // Left mid
    0, 1, 0,      // Tip
    
    0, 0, 0.1,    // Center base raised
    0.5, 0.3, 0,  // Right mid
    0, 1, 0,      // Tip
    
    // Stem
    -0.1, -0.2, 0,
    0.1, -0.2, 0,
    0, 0, 0,
  ]);
  
  // Define normals for proper lighting
  const normals = new Float32Array([
    // Front face normals
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
    
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
    
    // Back face normals
    0, 0, -1,
    0, 0, -1,
    0, 0, -1,
    
    0, 0, -1,
    0, 0, -1,
    0, 0, -1,
    
    // Stem normals
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
  ]);

  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  
  return geometry;
};

// Cache the geometry
const leafGeometry = createLeafGeometry();

// Add new camera transition interface
interface CameraTransition {
  startPosition: THREE.Vector3;
  targetPosition: THREE.Vector3;
  startTime: number;
  duration: number;
}

// Get growth stage based on level
const getGrowthStage = (level: number) => {
  if (level <= 5) return 'sapling';
  if (level <= 10) return 'young';
  if (level <= 15) return 'adolescent';
  return 'mature';
};

// Calculate camera distance based on tree scale and height
const getCameraConfig = (scale: number) => {
  // Calculate current tree height
  const treeHeight = BASE_TREE_HEIGHT * scale;
  
  // Camera parameters
  const fov = 35 * (Math.PI / 180);  // Convert FOV to radians
  const aspectRatio = window.innerWidth / window.innerHeight;
  const padding = 1.5;  // Increased padding to 50% for more space around tree
  
  // Calculate the vertical size needed at the tree's position
  // Add extra height to account for the ground offset (-2.2 in group position)
  const requiredVerticalSize = (treeHeight + 2.2) * padding;
  
  // Calculate the distance needed to fit the height in view
  // Using tangent: tan(fov/2) = (height/2) / distance
  const distanceForHeight = (requiredVerticalSize / 2) / Math.tan(fov / 2);
  
  // Ensure we're far enough back to see the width of the tree too
  const treeWidth = treeHeight * 1.2;  // Increased from 0.8 to 1.2 for wider view
  const distanceForWidth = (treeWidth * padding / 2) / (Math.tan(fov / 2) * aspectRatio);
  
  // Use the larger of the two distances and add extra distance for safety
  const distance = Math.max(distanceForHeight, distanceForWidth) * 1.2;
  
  // Camera height should be proportional to tree height but not too high
  const heightRatio = 0.3;  // Reduced from 0.4 to 0.3 to lower camera angle
  const height = (treeHeight * heightRatio) + 2.2;  // Add ground offset
  
  return {
    distance,
    height
  };
};

// Load tree models
const TreeModels: React.FC<{ type: string }> = ({ type }) => {
  const { scene } = useGLTF(`/models/trees/sapling_${type}.glb`);
  return <primitive object={scene} />;
};

useGLTF.preload('/models/trees/sapling_oak.glb');
useGLTF.preload('/models/trees/sapling_pine.glb');
useGLTF.preload('/models/trees/sapling_birch.glb');
useGLTF.preload('/models/trees/sapling_maple.glb');

export default function Tree3D({ level, onClick, customization, coinsCollected = 0, onBonusActivated, onLeafBoostUpdate }: Tree3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const trunkRef = useRef<THREE.Mesh>(null);
  const modelRef = useRef<THREE.Object3D>(null);
  const clockRef = useRef(0);
  const collectiblesRef = useRef<Collectible[]>([]);
  const [collectibles, setCollectibles] = useState<Collectible[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartPos = useRef<[number, number] | null>(null);
  const [shakeState, setShakeState] = useState<ShakeState | null>(null);
  const SHAKE_DURATION = 1.0;
  const SHAKE_DECAY = 2.5;
  const [growthBounce, setGrowthBounce] = useState<GrowthBounceState | null>(null);
  const prevLevelRef = useRef(level);
  const GROWTH_DURATION = 5.0;
  const GROWTH_DECAY = 1.2;
  const [spinState, setSpinState] = useState<SpinState | null>(null);
  const SPIN_DURATION = 1.0;
  const TOTAL_ROTATION = -Math.PI * 4;
  const [leafBoost, setLeafBoost] = useState<LeafBoostState>({ active: false, startTime: 0, duration: 5 });
  const prevScaleRef = useRef(1);
  const cloudsRef = useRef<THREE.Group>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  const [cameraTransition, setCameraTransition] = useState<CameraTransition | null>(null);
  const CAMERA_ORBIT_SPEED = 1.0;  // One full rotation during growth
  
  // Audio refs
  const backgroundMusicRef = useRef<HTMLAudioElement | null>(null);
  const coinSoundsRef = useRef<HTMLAudioElement[]>([]);
  const leafSoundsRef = useRef<HTMLAudioElement[]>([]);
  const coinCollectSoundsRef = useRef<HTMLAudioElement[]>([]);
  const [isAudioInitialized, setIsAudioInitialized] = useState(false);

  // Initialize audio
  useEffect(() => {
    if (!isAudioInitialized) {
      try {
        console.log('Initializing audio...');
        
        // Create background music element
        const bgMusic = new Audio(yard1);
        bgMusic.loop = true;
        bgMusic.volume = 0.3; // Set to 30% volume
        
        // Add event listeners for debugging
        bgMusic.addEventListener('play', () => console.log('Background music started playing'));
        bgMusic.addEventListener('pause', () => console.log('Background music paused'));
        bgMusic.addEventListener('error', (e) => console.error('Background music error:', e));
        bgMusic.addEventListener('canplay', () => {
          console.log('Background music ready to play');
          // Try to play when ready
          bgMusic.play().catch(err => {
            console.error('Background music autoplay failed:', err);
            // Add a click handler to start music on user interaction
            const startAudio = () => {
              bgMusic.play().catch(console.error);
              document.removeEventListener('click', startAudio);
              document.removeEventListener('touchstart', startAudio);
            };
            document.addEventListener('click', startAudio);
            document.addEventListener('touchstart', startAudio);
          });
        });
        
        backgroundMusicRef.current = bgMusic;

        // Create coin sound elements
        const coinSounds = [coin1, coin2, coin3].map(src => {
          const audio = new Audio(src);
          audio.volume = 0.5;
          return audio;
        });
        coinSoundsRef.current = coinSounds;

        // Create leaf sound elements
        const leafSounds = [leaf1, leaf2].map(src => {
          const audio = new Audio(src);
          audio.volume = 0.5;
          return audio;
        });
        leafSoundsRef.current = leafSounds;

        // Create coin collection sound elements
        const coinCollectSounds = [coincollect1, coincollect2].map(src => {
          const audio = new Audio(src);
          audio.volume = 0.5;
          return audio;
        });
        coinCollectSoundsRef.current = coinCollectSounds;
        
        setIsAudioInitialized(true);
        console.log('Audio initialization complete');
      } catch (error) {
        console.error('Error during audio initialization:', error);
      }
    }

    // Cleanup function
    return () => {
      if (backgroundMusicRef.current) {
        console.log('Cleaning up audio...');
        backgroundMusicRef.current.pause();
        backgroundMusicRef.current = null;
      }
    };
  }, [isAudioInitialized]);

  // Function to play random coin sound
  const playRandomCoinSound = useCallback(() => {
    if (coinSoundsRef.current.length > 0) {
      const randomIndex = Math.floor(Math.random() * coinSoundsRef.current.length);
      const sound = coinSoundsRef.current[randomIndex];
      sound.currentTime = 0; // Reset to start
      sound.play().catch(err => console.log('Coin sound playback failed:', err));
    }
  }, []);
  const playRandomCoinCollectSound = useCallback(() => {
    if (coinCollectSoundsRef.current.length > 0) {
      console.log('Attempting to play coin collection sound...');
      const randomIndex = Math.floor(Math.random() * coinCollectSoundsRef.current.length);
      const sound = coinCollectSoundsRef.current[randomIndex];
      
      // Create and play a new Audio instance for each collection
      const newSound = new Audio(randomIndex === 0 ? coincollect1 : coincollect2);
      newSound.volume = 0.5;
      
      try {
        // Play both the cached and new sound for redundancy
        sound.currentTime = 0;
        sound.play().catch(err => {
          console.error('Cached sound playback failed:', err);
          // Try the new sound instance
          newSound.play().catch(err => {
            console.error('New sound playback failed:', err);
          });
        });
      } catch (err) {
        console.error('Error in coin collection sound playback:', err);
      }
    } else {
      console.warn('Coin collection sounds not initialized');
    }
  }, []);

  // Function to play random leaf sound
  const playRandomLeafSound = useCallback(() => {
    if (leafSoundsRef.current.length > 0) {
      const randomIndex = Math.floor(Math.random() * leafSoundsRef.current.length);
      const sound = leafSoundsRef.current[randomIndex];
      sound.currentTime = 0; // Reset to start
      sound.play().catch(err => console.log('Leaf sound playback failed:', err));
    }
  }, []);

  // Modify the model scale based on level and tree type
  const getModelScale = useCallback(() => {
    // Start at scale 1.0 and grow from there
    const baseScale = 1.0 + ((level - 1) * 0.15);  // Increased from 0.1 to 0.15 for more noticeable growth
    
    // Add extra scale for milestone levels
    const milestoneBonus = Math.floor(level / 5) * 0.15;  // Increased from 0.1 to 0.15
    
    // Adjust final scale based on tree type
    const typeMultiplier = customization.treeType === 'pine' ? 0.8 : 1.0;
    
    const overall = baseScale * (1 + milestoneBonus) * typeMultiplier;
    
    return {
      overall,
      trunk: overall,
      leaves: overall
    };
  }, [level, customization.treeType]);

  const growthStage = getGrowthStage(level);
  
  // Initialize camera config after getModelScale is defined
  const currentCameraConfig = useRef(getCameraConfig(getModelScale().overall));
  const cameraConfig = getCameraConfig(getModelScale().overall);

  // Calculate current tree height based on scale
  const currentTreeHeight = BASE_TREE_HEIGHT * getModelScale().overall;

  // Material definitions
  const groundGeometry = new THREE.CircleGeometry(8, 12);
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: "#4CAF50",
    roughness: 1.0,
    metalness: 0,
    flatShading: true
  });

  // Ground decoration objects
  const rockGeometry = new THREE.DodecahedronGeometry(0.3);
  const rockMaterial = new THREE.MeshStandardMaterial({
    color: "#808080",
    roughness: 1.0,
    metalness: 0,
    flatShading: true
  });

  const grassGeometry = new THREE.ConeGeometry(0.1, 0.4, 3);
  const grassMaterial = new THREE.MeshStandardMaterial({
    color: "#2E7D32",
    roughness: 1.0,
    metalness: 0,
    flatShading: true
  });

  // Generate random positions for ground decorations
  const groundDecorations = React.useMemo<GroundDecoration[]>(() => {
    const decorations: GroundDecoration[] = [];
    // Add rocks
    for (let i = 0; i < 15; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 2 + Math.random() * 9; // Between 2 and 11 units from center
      const scale = 0.5 + Math.random() * 0.5;
      decorations.push({
        type: 'rock',
        position: [
          Math.cos(angle) * radius,
          0.15, // Half height of rock
          Math.sin(angle) * radius
        ],
        rotation: [0, Math.random() * Math.PI, 0],
        scale: scale,
        radius: 0.3 * scale  // Rock collision radius based on scale
      });
    }
    // Add grass tufts
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 1.5 + Math.random() * 9.5; // Between 1.5 and 11 units from center
      const scale = 0.8 + Math.random() * 0.4;
      decorations.push({
        type: 'grass',
        position: [
          Math.cos(angle) * radius,
          0.2, // Half height of grass
          Math.sin(angle) * radius
        ],
        rotation: [0, Math.random() * Math.PI, Math.random() * 0.2],
        scale: scale,
        radius: 0.1 * scale  // Grass collision radius based on scale
      });
    }
    return decorations;
  }, []);

  const leafColors = (() => {
    const baseColor = new THREE.Color(customization.leafColor);
    const hsl = { h: 0, s: 0, l: 0 };
    baseColor.getHSL(hsl);
    
    return Array.from({ length: 6 }, (_, i) => {
      const color = new THREE.Color().setHSL(
        hsl.h,
        Math.max(0, hsl.s - (i * 0.05)),
        hsl.l + (i * 0.03)
      );
      return color;
    });
  })();

  const generateSaplingBranches = (trunkHeight: number): BranchData[] => {
    // Create 3-4 main branches for saplings
    const numBranches = 3 + Math.floor(Math.random() * 2);
    const branches: BranchData[] = [];
    
    // Height distribution for branches - use absolute positions instead of trunk ratios
    const heightRatios = Array(numBranches).fill(0)
      .map((_, i) => 1.0 + (i * 0.3)); // Fixed positions instead of trunk ratios
    
    heightRatios.forEach((heightRatio, i) => {
      // Alternate sides for branches
      const angle = (i * (Math.PI * 2 / numBranches)) + (Math.PI / 4);
      const branchLength = 0.4 + Math.random() * 0.2;
      const upwardAngle = Math.PI / 4;
      
      branches.push({
        position: [0, heightRatio, 0], // Use absolute height instead of trunk ratio
        scale: [branchLength, branchLength * 0.2, branchLength * 0.2],
        rotation: [0, angle, upwardAngle]
      });
    });
    
    return branches;
  };

  const leafData: LeafData[] = React.useMemo(() => {
    const getLeafConfig = () => {
      switch (growthStage) {
        case 'sapling':
          return {
            sections: customization.treeType === 'pine' ? 0 : 1,
            scale: 0.3,
            heightMultiplier: 0.5
          };
        case 'young':
          return {
            sections: 1,
            scale: 0.6,
            heightMultiplier: 0.8
          };
        case 'adolescent':
          return {
            sections: 2,
            scale: 0.8,
            heightMultiplier: 0.9
          };
        default: // mature
          return {
            sections: Math.min(1 + Math.floor(level / 4), customization.treeType === 'pine' ? 8 : 3),
            scale: 1.0,
            heightMultiplier: 1.0
          };
      }
    };

    const leafConfig = getLeafConfig();
    if (leafConfig.sections === 0) return [];

    if (growthStage === 'sapling' && customization.treeType !== 'pine') {
      // Generate branches for the sapling
      const branches = generateSaplingBranches(currentTreeHeight);
      
      // Create leaf tufts at the end of each branch
      return branches.map((branch) => {
        // Calculate leaf tuft position at branch end
        const branchTip = new THREE.Vector3(
          branch.scale[0], // Use branch length
          0,
          0
        ).applyEuler(new THREE.Euler(0, branch.rotation[1], branch.rotation[2]));

        return {
          position: [
            branch.position[0] + branchTip.x,
            branch.position[1] + branchTip.y,
            branch.position[2] + branchTip.z
          ] as [number, number, number],
          scale: [0.15, 0.15, 0.15] as [number, number, number],
          rotation: branch.rotation as [number, number, number],
          color: leafColors[0]
        };
      });
    }

    const leaves = Array.from({ length: leafConfig.sections }, (_, i) => {
      const heightRatio = i / Math.max(leafConfig.sections - 1, 1);
      
      if (customization.treeType === 'pine') {
        // For pine trees, stack leaves vertically with perfect symmetry
        return {
          position: [
            0,
            currentTreeHeight * 1.2 + (i * 1.2 * leafConfig.heightMultiplier),
            0
          ] as [number, number, number],
          scale: [
            (1.2 - (heightRatio * 0.4)) * leafConfig.scale,
            1 * leafConfig.scale,
            (1.2 - (heightRatio * 0.4)) * leafConfig.scale
          ] as [number, number, number],
          rotation: [0, (Math.PI / 4) * i, 0] as [number, number, number],
          color: leafColors[Math.min(i, leafColors.length - 1)]
        };
      } else {
        // For other trees, use different symmetric patterns based on growth stage
        const numLeavesPerLayer = growthStage === 'sapling' ? 2 :  // Only 2 small tufts for saplings
                                 growthStage === 'young' ? 2 : 
                                 growthStage === 'adolescent' ? 3 : 4;
        
        const angleStep = (Math.PI * 2) / numLeavesPerLayer;
        const layerLeaves: LeafData[] = [];
        
        for (let j = 0; j < numLeavesPerLayer; j++) {
          const angle = j * angleStep + (growthStage === 'sapling' ? Math.PI / 4 : 0); // Rotate 45 degrees for saplings
          const radius = growthStage === 'sapling' ? 
            0.3 * leafConfig.scale : // Smaller radius for saplings
            (1.0 - heightRatio * 0.3) * leafConfig.scale;
          
          layerLeaves.push({
            position: [
              Math.cos(angle) * radius,
              currentTreeHeight * (growthStage === 'sapling' ? 0.95 : 0.8) + (i * 1.2 * leafConfig.heightMultiplier),
              Math.sin(angle) * radius
            ] as [number, number, number],
            scale: [
              (growthStage === 'sapling' ? 0.3 : 1.0 - (heightRatio * 0.2)) * leafConfig.scale,
              (growthStage === 'sapling' ? 0.3 : 1.0) * leafConfig.scale,
              (growthStage === 'sapling' ? 0.3 : 1.0 - (heightRatio * 0.2)) * leafConfig.scale
            ] as [number, number, number],
            rotation: [0, angle, 0] as [number, number, number],
            color: leafColors[Math.min(i, leafColors.length - 1)]
          });
        }
        return layerLeaves;
      }
    }).flat();

    return leaves;
  }, [growthStage, level, customization.treeType, leafColors, currentTreeHeight]);

  const createCollectible = (
    type: 'coin' | 'leaf',
    position: Vec3,
    velocity: Vec3,
    color?: string
  ): Collectible | null => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    
    // Validate required properties
    if (!position || !velocity || !Array.isArray(position) || !Array.isArray(velocity) || 
        position.length !== 3 || velocity.length !== 3 || 
        position.some(n => typeof n !== 'number') || 
        velocity.some(n => typeof n !== 'number')) {
      console.error('Invalid collectible properties:', { position, velocity });
      return null;
    }

    return {
      id,
      type,
      position: [...position],
      velocity: [...velocity],
      rotation: Math.random() * Math.PI * 2,
      tilt: 0,
      scale: 1,
      isCollecting: false,
      stoppedTime: 0,
      collectionStartTime: 0,
      initialPosition: [...position],
      targetPosition: [0, 0, 0],
      color,
      spawnTime: clockRef.current,
      opacity: 1.0,
      animationType: 'collect',
      castShadow: true
    };
  };

  const spawnCoins = () => {
    let numCoins = leafBoost.active ? Math.ceil(2 * 1.2) : 2;
    const newCoins: Collectible[] = [];
    
    for (let i = 0; i < numCoins; i++) {
      let spawnPosition: Vec3;
      if (leafData.length > 0) {
        const randomLeaf = leafData[Math.floor(Math.random() * leafData.length)];
        const offsetX = (Math.random() - 0.5) * 0.2;
        const offsetZ = (Math.random() - 0.5) * 0.2;
        spawnPosition = [
          randomLeaf.position[0] + offsetX,
          randomLeaf.position[1],
          randomLeaf.position[2] + offsetZ
        ];
      } else {
        const offsetX = (Math.random() - 0.5) * 0.2;
        const offsetZ = (Math.random() - 0.5) * 0.2;
        spawnPosition = [offsetX, currentTreeHeight * 0.95, offsetZ];
      }
      
      // Use full 360-degree range for spawn angle
      const angle = Math.random() * Math.PI * 2;
      const initialSpeed = 3;
      const upwardVelocity = 8;
      const horizontalVelocity = initialSpeed + Math.random() * 2;
      
      const coinVelocity: Vec3 = [
        Math.cos(angle) * horizontalVelocity,
        upwardVelocity,
        Math.sin(angle) * horizontalVelocity
      ];

      const coin = createCollectible('coin', spawnPosition, coinVelocity);
      if (coin) {
        newCoins.push(coin);
      }
    }
    
    if (newCoins.length > 0) {
      collectiblesRef.current = [...collectiblesRef.current, ...newCoins];
      setCollectibles(collectiblesRef.current);
    }
  };

  const spawnLeaves = () => {
    const numLeaves = 2;
    const newLeaves: Collectible[] = [];
    
    for (let i = 0; i < numLeaves; i++) {
      let spawnPosition: Vec3;
      if (leafData.length > 0) {
        const randomLeaf = leafData[Math.floor(Math.random() * leafData.length)];
        const offsetX = (Math.random() - 0.5) * 0.2;
        const offsetZ = (Math.random() - 0.5) * 0.2;
        spawnPosition = [
          randomLeaf.position[0] + offsetX,
          randomLeaf.position[1],
          randomLeaf.position[2] + offsetZ
        ];
      } else {
        const offsetX = (Math.random() - 0.5) * 0.2;
        const offsetZ = (Math.random() - 0.5) * 0.2;
        spawnPosition = [offsetX, currentTreeHeight * 0.95, offsetZ];
      }
      
      const angle = (Math.PI * 0.25) + (Math.random() * Math.PI * 0.5);
      const initialSpeed = 2;
      const upwardVelocity = 6;
      const horizontalVelocity = initialSpeed + Math.random() * 1;
      
      const leafVelocity: Vec3 = [
        Math.cos(angle) * horizontalVelocity,
        upwardVelocity,
        Math.sin(angle) * horizontalVelocity
      ];

      const randomLeafColor = leafColors[Math.floor(Math.random() * leafColors.length)].getHexString();
      const leaf = createCollectible('leaf', spawnPosition, leafVelocity, `#${randomLeafColor}`);
      if (leaf) {
        newLeaves.push(leaf);
      }
    }
    
    if (newLeaves.length > 0) {
      collectiblesRef.current = [...collectiblesRef.current, ...newLeaves];
      setCollectibles(collectiblesRef.current);
    }
  };

  const spawnCelebrationCoins = useCallback(() => {
    const numCoins = 10;
    const radius = 2;
    const height = 5;
    const velocityMagnitude = 8;
    const newCoins: Collectible[] = [];

    for (let i = 0; i < numCoins; i++) {
      const angle = (i / numCoins) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      
      const spawnPosition: Vec3 = [x, height, z];
      const coinVelocity: Vec3 = [
        -x * (velocityMagnitude / radius),
        velocityMagnitude * 0.8,
        -z * (velocityMagnitude / radius)
      ];

      const coin = createCollectible('coin', spawnPosition, coinVelocity);
      if (coin) {
        newCoins.push(coin);
      }
    }

    if (newCoins.length > 0) {
      collectiblesRef.current = [...collectiblesRef.current, ...newCoins];
      setCollectibles(collectiblesRef.current);
    }
  }, []);

  const collectItem = (itemId: number, camera: THREE.Camera) => {
    const item = collectiblesRef.current.find(c => c.id === itemId);
    if (!item || item.isCollecting) return;
  
    // Play collection sound if it's a coin
    if (item.type === 'coin') {
      console.log('Coin collected, playing sound...');
      // Try to play sound immediately
      if (isAudioInitialized) {
        playRandomCoinCollectSound();
      } else {
        // If audio isn't initialized, try to initialize it now
        const sound = new Audio(coincollect1);
        sound.volume = 0.5;
        sound.play().catch(err => console.error('Fallback sound failed:', err));
      }
    }

    // Calculate a position up and to the left relative to the camera's view
    const upwardOffset = cameraConfig.distance * 0.8;
    const leftwardOffset = -cameraConfig.distance * 0.4;
    const forwardOffset = -cameraConfig.distance * 0.2;

    // Create a vector for the camera's right direction
    const cameraRight = new THREE.Vector3();
    camera.getWorldDirection(cameraRight);
    cameraRight.cross(new THREE.Vector3(0, 1, 0)).normalize();

    // Calculate the target position using camera's orientation
    const targetPosition = new THREE.Vector3()
      .addVectors(
        camera.position,
        new THREE.Vector3(0, upwardOffset, 0)
      )
      .add(cameraRight.multiplyScalar(leftwardOffset))
      .add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(forwardOffset));

    // Instead of filtering, mark ALL instances of this coin for collection
    collectiblesRef.current = collectiblesRef.current.map(c => 
      c.id === itemId ? ({
        ...c,
        isCollecting: true,
        collectionStartTime: clockRef.current,
        initialPosition: [...c.position] as Vec3,
        targetPosition: [targetPosition.x, targetPosition.y, targetPosition.z] as Vec3,
        animationType: 'collect' as const
      }) : c
    );

    setCollectibles(collectiblesRef.current);

    // Call onClick to increment coins in parent component
    if (item.type === 'coin') {
      onClick();
      checkBonuses(coinsCollected + 1);
    } else if (item.type === 'leaf') {
      setLeafBoost({
        active: true,
        startTime: clockRef.current,
        duration: 5
      });
    }
  };

  // Add this useEffect after other useEffects
  useEffect(() => {
    // Reapply colors when customization changes
    if (modelRef.current) {
      modelRef.current.traverse((child: THREE.Object3D) => {
        if (child instanceof THREE.Mesh) {
          const name = child.name.toLowerCase();
          if (name.includes('leaf') || name.includes('leaves') || name.includes('tuft')) {
            if (child.material instanceof THREE.Material) {
              child.material = child.material.clone();  // Clone to avoid sharing materials
              child.material.color = new THREE.Color(customization.leafColor);
            }
          } else if (name.includes('trunk') || name.includes('stem')) {
            if (child.material instanceof THREE.Material) {
              child.material = child.material.clone();  // Clone to avoid sharing materials
              child.material.color = new THREE.Color(customization.trunkColor);
            }
          }
        }
      });
    }
  }, [customization.leafColor, customization.trunkColor]);


  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (isDragging) {
      setIsDragging(false);
      return;
    }

    // Add debug logging
    console.log('Clicked object userData:', event.object.userData);
    console.log('Clicked object:', event.object);

    // Check if we clicked a collectible (check both itemId and id)
    const itemId = event.object.userData.itemId || event.object.userData.id;
    if (itemId) {
      console.log('Found collectible with ID:', itemId);
      collectItem(itemId, event.camera);
      event.stopPropagation();
      return;
    }

    // Check if we clicked any part of the tree
    // Traverse up the parent chain to check if any parent is a tree part
    let currentObject: THREE.Object3D | null = event.object;
    while (currentObject) {
      if (currentObject.userData.isTreePart) {
        setShakeState({ startTime: clockRef.current, intensity: 1.0 });
        
        if (Math.random() < 0.01) {
          spawnLeaves();
        } else {
          spawnCoins();
        }
        
        event.stopPropagation();
        return;
      }
      currentObject = currentObject.parent;
    }
  };

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    dragStartPos.current = [event.clientX, event.clientY];
  };

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!dragStartPos.current) return;

    const dx = event.clientX - dragStartPos.current[0];
    const dy = event.clientY - dragStartPos.current[1];
    const dragDistance = Math.sqrt(dx * dx + dy * dy);

    if (dragDistance > 5) {
      setIsDragging(true);
      // Check for coin collection during drag
      if (event.intersections.some(intersect => intersect.object.userData.itemId)) {
        const itemId = event.intersections.find(intersect => intersect.object.userData.itemId)?.object.userData.itemId;
        if (itemId) collectItem(itemId, event.camera);
      }
    }
  };

  const handlePointerUp = () => {
    dragStartPos.current = null;
    if (isDragging) {
      setIsDragging(false);
    }
  };

  // Add bonus thresholds with exponential scaling
  const getThreshold = (baseThreshold: number, coinsCollected: number) => {
    const scaleFactor = 1.5;  // 50% increase each time
    const tier = Math.floor(coinsCollected / (baseThreshold * 2));
    return Math.round(baseThreshold * Math.pow(scaleFactor, tier));
  };

  // Check for bonus activation when coins are collected
  const checkBonuses = (totalCoins: number) => {
    const baseThresholds = {
      multiplier: 10,
      autoCollect: 25,
      fastGrow: 50
    };

    bonusIcons.forEach(icon => {
      const currentThreshold = getThreshold(baseThresholds[icon.type], coinsCollected);
      if (totalCoins % currentThreshold === 0 && totalCoins > 0) {
        // Activate the bonus
        setBonusIcons(prevIcons => 
          prevIcons.map(prevIcon => 
            prevIcon.id === icon.id ? {
              ...prevIcon,
              active: true,
              startTime: clockRef.current
            } : prevIcon
          )
        );
        
        // Notify parent component
        onBonusActivated?.(icon.type);
      }
    });
  };

  // Update the bonus icons initialization with descriptions
  const [bonusIcons, setBonusIcons] = useState<BonusIcon[]>([
    {
      id: 'multiplier',
      type: 'multiplier',
      position: [-3.5, 2.5, -3],
      rotation: 0,
      scale: 1,
      active: false,
      startTime: 0,
      duration: 5,  // 5 seconds for multiplier
      description: '2x Coins (5s): Doubles all coin drops'
    },
    {
      id: 'autoCollect',
      type: 'autoCollect',
      position: [-3.5, 1.5, -3],
      rotation: 0,
      scale: 1,
      active: false,
      startTime: 0,
      duration: 8,  // 8 seconds for auto collect
      description: 'Auto Collect (8s): Collects nearby coins'
    },
    {
      id: 'fastGrow',
      type: 'fastGrow',
      position: [-3.5, 0.5, -3],
      rotation: 0,
      scale: 1,
      active: false,
      startTime: 0,
      duration: 10,  // 10 seconds for fast grow
      description: 'Fast Growth (10s): 50% faster growth'
    }
  ]);

  // Function to start a camera transition
  const startCameraTransition = useCallback((targetConfig: { distance: number; height: number }) => {
    if (!cameraRef.current) return;

    const currentPos = cameraRef.current.position.clone();
    const targetPos = new THREE.Vector3(0, targetConfig.height, targetConfig.distance);

    setCameraTransition({
      startPosition: currentPos,
      targetPosition: targetPos,
      startTime: clockRef.current,
      duration: 1.0  // 1 second transition
    });
  }, []);

  // Update useEffect for level changes to use camera transition
  useEffect(() => {
    if (level > prevLevelRef.current) {
      // Store current scale before growth
      prevScaleRef.current = groupRef.current?.scale.x || 1;
      
      // Start camera transition to new position
      const newCameraConfig = getCameraConfig(getModelScale().overall);
      startCameraTransition(newCameraConfig);
      
      // Force collect any stuck coins
      if (collectiblesRef.current.length > 0 && cameraRef.current) {
        const targetPos = new THREE.Vector3()
          .addVectors(
            cameraRef.current.position,
            new THREE.Vector3(0, cameraConfig.distance * 0.8, -cameraConfig.distance * 0.3)
          );

        collectiblesRef.current = collectiblesRef.current.map(item => ({
          ...item,
          isCollecting: true,
          collectionStartTime: clockRef.current,
          initialPosition: [...item.position] as Vec3,
          targetPosition: [targetPos.x, targetPos.y, targetPos.z]
        }));
        setCollectibles(collectiblesRef.current);
      }
      
      // For milestone levels (multiples of 5), do spin and coin celebration
      if (level % 5 === 0 && level === Math.floor(level)) {
        setGrowthBounce({ 
          startTime: clockRef.current, 
          intensity: 1.0 
        });
        setSpinState({
          startTime: clockRef.current,
          totalRotation: TOTAL_ROTATION,
          duration: SPIN_DURATION
        });
        spawnCelebrationCoins();
      } else {
        // For non-milestone levels, just do growth animation
        setGrowthBounce({ 
          startTime: clockRef.current, 
          intensity: 1.0 
        });
      }
      
      prevLevelRef.current = level;
    }
  }, [level, TOTAL_ROTATION, spawnCelebrationCoins, startCameraTransition, cameraConfig.distance, getModelScale]);

  // Physics timestep constants
  const TIMESTEP = 1/60;
  const MAX_STEPS = 5;
  const lastTime = useRef(0);

  useFrame((state, delta) => {
    clockRef.current = state.clock.getElapsedTime();
    
    // Update camera transition
    updateCameraTransition(delta);

    // Calculate actual elapsed time since last frame
    const time = state.clock.getElapsedTime();
    const deltaTime = time - lastTime.current;
    lastTime.current = time;

    // Update physics with fixed timestep, allowing for frame drops
    let physicsTime = deltaTime;
    let steps = 0;
    
    while (physicsTime > TIMESTEP && steps < MAX_STEPS) {
      updatePhysics(TIMESTEP, state.camera);  // Pass camera to updatePhysics
      physicsTime -= TIMESTEP;
      steps++;
    }
    
    // If there's remaining time, do one last update
    if (physicsTime > 0 && steps < MAX_STEPS) {
      updatePhysics(physicsTime, state.camera);  // Pass camera here too
    }

    // Always update state after physics if we have coins
    if (collectiblesRef.current.length > 0) {
      setCollectibles([...collectiblesRef.current]);
    }

    // Handle non-physics animations
    updateAnimations(deltaTime);

    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.02; // Slow rotation
    }
  });

  const updatePhysics = (deltaTime: number, camera: THREE.Camera) => {
    // Create a Set of IDs that should be removed
    const idsToRemove = new Set<number>();
    
    // First pass: mark items for removal
    collectiblesRef.current.forEach(item => {
      if (!item.position || 
          item.position[1] < PHYSICS.MIN_VALID_HEIGHT || 
          Math.abs(item.position[0]) > PHYSICS.MAX_VALID_DISTANCE || 
          Math.abs(item.position[2]) > PHYSICS.MAX_VALID_DISTANCE ||
          (item.isCollecting && clockRef.current - item.collectionStartTime >= PHYSICS.COLLECTION_DURATION)) {
        idsToRemove.add(item.id);
      }
    });

    // Update positions and accumulate collisions
    const collisions: PhysicsCollision[] = [];
    const updatedCollectibles = collectiblesRef.current
      .filter(item => !idsToRemove.has(item.id))
      .map((item, i) => {
        // Skip physics for collecting items
        if (item.isCollecting) {
          const collectionTime = clockRef.current - item.collectionStartTime;
          const progress = Math.min(collectionTime / PHYSICS.COLLECTION_DURATION, 1);
          const easedProgress = 1 - Math.pow(1 - progress, PHYSICS.COLLECTION_EASING);
          
          if (item.animationType === 'timeout') {
            // Poof animation - scale down and fade out in place, 5x faster
            const poofProgress = Math.min(progress * 5, 1);  // Simplified progress calculation
            const poofScale = Math.max(0.1, 1 - poofProgress);  // Linear scale reduction
            const opacity = Math.max(0, 1 - poofProgress);  // Linear fade out
            
            return {
              ...item,
              position: item.initialPosition,  // Stay in place
              scale: poofScale,
              opacity,
              rotation: item.rotation + (deltaTime * PHYSICS.COLLECTION_ROTATION_SPEED * Math.PI * 4),  // Spin even faster
              castShadow: opacity > 0.1  // Disable shadow when nearly invisible
            };
          } else {
            // Regular collection animation
            const newPosition: Vec3 = [
              item.initialPosition[0] + (item.targetPosition[0] - item.initialPosition[0]) * easedProgress,
              item.initialPosition[1] + (item.targetPosition[1] - item.initialPosition[1]) * easedProgress,
              item.initialPosition[2] + (item.targetPosition[2] - item.initialPosition[2]) * easedProgress
            ];

            const opacityProgress = Math.min(easedProgress * 4, 1);
            const opacity = Math.max(0, 1 - opacityProgress);

            return {
              ...item,
              position: newPosition,
              scale: Math.max(0.25, 1 - easedProgress),
              opacity,
              rotation: item.rotation + (deltaTime * PHYSICS.COLLECTION_ROTATION_SPEED * Math.PI),
              castShadow: opacity > 0.1  // Disable shadow when nearly invisible
            };
          }
        }

        // Regular physics update for non-collecting items
        const velocity = Math.sqrt(
          item.velocity[0] * item.velocity[0] + 
          item.velocity[1] * item.velocity[1] + 
          item.velocity[2] * item.velocity[2]
        );

        // Check for stuck coins
        if (velocity < PHYSICS.STUCK_VELOCITY_THRESHOLD && 
            item.stoppedTime > PHYSICS.STUCK_TIME_THRESHOLD) {
          idsToRemove.add(item.id);
          return forceCollectItem(item, camera);
        }

        // Ground collision with proper coin orientation
        const coinBottomY = item.position[1] - (PHYSICS.COIN_HEIGHT / 2);
        if (coinBottomY <= PHYSICS.GROUND_OFFSET) {
          // Play collision sound if velocity is significant
          const impactSpeed = Math.abs(item.velocity[1]);
          if (impactSpeed > 1.0) { // Only play sound for significant impacts
            if (item.type === 'coin') {
              playRandomCoinSound();
            } else if (item.type === 'leaf') {
              playRandomLeafSound();
            }
          }

          // Place coin so its bottom edge is at ground level
          const newY = PHYSICS.GROUND_OFFSET + (PHYSICS.COIN_HEIGHT / 2);
          item.position[1] = newY;
          
          const horizontalSpeed = Math.sqrt(
            item.velocity[0] * item.velocity[0] + 
            item.velocity[2] * item.velocity[2]
          );

          // Apply more realistic friction when coin is on ground
          if (horizontalSpeed < PHYSICS.STOP_THRESHOLD) {
            item.stoppedTime += deltaTime;
            item.velocity[0] *= Math.pow(PHYSICS.STATIC_FRICTION, deltaTime);
            item.velocity[2] *= Math.pow(PHYSICS.STATIC_FRICTION, deltaTime);
            
            // Auto-collect after delay if nearly stopped
            if (item.stoppedTime > PHYSICS.AUTO_COLLECT_DELAY) {
              return forceCollectItem(item, camera);
            }
          } else {
            item.stoppedTime = 0;
            // Apply rolling friction for moving coins
            item.velocity[0] *= Math.pow(PHYSICS.ROLLING_FRICTION, deltaTime);
            item.velocity[2] *= Math.pow(PHYSICS.ROLLING_FRICTION, deltaTime);
          }

          // Bounce with proper energy loss
          if (item.velocity[1] < 0) {
            item.velocity[1] = -item.velocity[1] * PHYSICS.RESTITUTION;
            // Add slight random horizontal impulse on bounce
            const bounceAngle = Math.random() * Math.PI * 2;
            const bounceForce = Math.abs(item.velocity[1]) * 0.1;
            item.velocity[0] += Math.cos(bounceAngle) * bounceForce;
            item.velocity[2] += Math.sin(bounceAngle) * bounceForce;
          }
        }

        // Add collision detection
        for (let j = i + 1; j < collectiblesRef.current.length; j++) {
          const other = collectiblesRef.current[j];
          if (!other.isCollecting) {
            const dx = other.position[0] - item.position[0];
            const dy = other.position[1] - item.position[1];
            const dz = other.position[2] - item.position[2];
            const distSq = dx * dx + dy * dy + dz * dz;
            if (distSq < PHYSICS.COLLISION_RADIUS * PHYSICS.COLLISION_RADIUS) {
              const dist = Math.sqrt(distSq);
              const nx = dx / dist;
              const ny = dy / dist;
              const nz = dz / dist;
              const relVelX = other.velocity[0] - item.velocity[0];
              const relVelY = other.velocity[1] - item.velocity[1];
              const relVelZ = other.velocity[2] - item.velocity[2];
              const impactSpeed = relVelX * nx + relVelY * ny + relVelZ * nz;
              if (impactSpeed < 0) {
                collisions.push({
                  a: i,
                  b: j,
                  normal: [nx, ny, nz],
                  depth: PHYSICS.COLLISION_RADIUS - dist,
                  impactSpeed
                });
              }
            }
          }
        }

        // Update physics
        const newVelocity: Vec3 = [...item.velocity];
        
        // Apply gravity and air resistance
        newVelocity[0] *= Math.pow(PHYSICS.AIR_RESISTANCE, deltaTime);
        newVelocity[1] -= PHYSICS.GRAVITY * deltaTime;
        newVelocity[2] *= Math.pow(PHYSICS.AIR_RESISTANCE, deltaTime);
        
        // Update position
        const newPosition: Vec3 = [
          item.position[0] + newVelocity[0] * deltaTime,
          item.position[1] + newVelocity[1] * deltaTime,
          item.position[2] + newVelocity[2] * deltaTime
        ];

        return {
          ...item,
          position: newPosition,
          velocity: newVelocity,
          rotation: item.rotation + (deltaTime * PHYSICS.COLLECTION_ROTATION_SPEED * Math.PI)
        };
      });

    // Handle collisions after all positions are updated
    for (const collision of collisions) {
      const { a, b, normal, depth, impactSpeed } = collision;
      const itemA = updatedCollectibles[a];
      const itemB = updatedCollectibles[b];
      if (itemA && itemB && !itemA.isCollecting && !itemB.isCollecting && 
          !idsToRemove.has(itemA.id) && !idsToRemove.has(itemB.id)) {
        // Apply collision response
        const restitution = 0.5;
        const j = -(1 + restitution) * impactSpeed / 2;
        itemA.velocity[0] -= j * normal[0];
        itemA.velocity[1] -= j * normal[1];
        itemA.velocity[2] -= j * normal[2];
        itemB.velocity[0] += j * normal[0];
        itemB.velocity[1] += j * normal[1];
        itemB.velocity[2] += j * normal[2];
        
        // Separate the objects
        const separation = depth / 2;
        itemA.position[0] -= separation * normal[0];
        itemA.position[1] -= separation * normal[1];
        itemA.position[2] -= separation * normal[2];
        itemB.position[0] += separation * normal[0];
        itemB.position[1] += separation * normal[1];
        itemB.position[2] += separation * normal[2];
      }
    }

    // Final cleanup and state update
    collectiblesRef.current = updatedCollectibles.filter(item => !idsToRemove.has(item.id));
    setCollectibles(collectiblesRef.current);
  };

  const updateAnimations = (deltaTime: number) => {
    // Handle growth bounce animation
    if (growthBounce) {
      const elapsed = clockRef.current - growthBounce.startTime;
      if (elapsed >= GROWTH_DURATION) {
        setGrowthBounce(null);
        if (groupRef.current) {
          // Set final scale based on growth stage
          const finalScale = getModelScale().overall;
          groupRef.current.scale.setScalar(finalScale);
          groupRef.current.rotation.y = (Math.PI / 18) * level;
          
          // Reset camera to front view
          if (cameraRef.current) {
            const config = getCameraConfig(finalScale);
            cameraRef.current.position.set(0, config.height, config.distance);
            cameraRef.current.lookAt(0, 0, 0);
          }
        }
      } else {
        const progress = elapsed / GROWTH_DURATION;
        const intensity = growthBounce.intensity * Math.exp(-GROWTH_DECAY * progress);
        
        // Calculate target scale based on current level's growth stage
        const targetScale = getModelScale().overall;
        const startScale = prevScaleRef.current;
        
        // Enhanced growth animation with more dramatic bounce
        const growthProgress = Math.pow(progress, 0.6); // Slower initial growth
        const bouncePhase = progress * Math.PI * 3; // Three complete bounce cycles
        const bounce = 1 + Math.sin(bouncePhase) * 0.1 * (1 - progress) * intensity; // Fixed bounce calculation
        const currentScale = startScale + (targetScale - startScale) * growthProgress;
        
        if (groupRef.current) {
          // Apply scale with enhanced bounce effect
          groupRef.current.scale.setScalar(currentScale * bounce);
          
          // Add slight swaying during growth
          const sway = Math.sin(progress * Math.PI * 3) * 0.03 * (1 - progress);
          const startRotation = (Math.PI / 18) * (level - 1);
          const endRotation = (Math.PI / 18) * level;
          groupRef.current.rotation.y = startRotation + (endRotation - startRotation) * growthProgress + sway;
          
          // Add slight tilt during growth
          groupRef.current.rotation.z = Math.sin(progress * Math.PI * 2) * 0.03 * (1 - progress);
        }
      }
    }

    // Handle shake animation - apply to both model and trunk refs
    if (shakeState) {
      const elapsed = clockRef.current - shakeState.startTime;
      if (elapsed >= SHAKE_DURATION) {
        setShakeState(null);
        // Reset both refs to ensure clean state
        if (trunkRef.current) {
          trunkRef.current.rotation.x = 0;
          trunkRef.current.rotation.z = 0;
        }
        if (modelRef.current) {
          modelRef.current.rotation.x = 0;
          modelRef.current.rotation.z = 0;
        }
      } else {
        const progress = elapsed / SHAKE_DURATION;
        const intensity = shakeState.intensity * Math.exp(-SHAKE_DECAY * progress);
        const shake = Math.sin(elapsed * 30) * 0.04 * intensity;
        
        // Apply shake to both refs - the one that's active will be rendered
        if (trunkRef.current) {
          trunkRef.current.rotation.x = shake;
          trunkRef.current.rotation.z = shake;
        }
        if (modelRef.current) {
          modelRef.current.rotation.x = shake;
          modelRef.current.rotation.z = shake;
        }
      }
    }

    // Handle spin animation
    if (spinState) {
      const elapsed = clockRef.current - spinState.startTime;
      if (elapsed >= spinState.duration) {
        setSpinState(null);
        if (groupRef.current) {
          groupRef.current.rotation.y = (Math.PI / 18) * level; // Reset to level-based rotation
        }
      } else {
        const progress = elapsed / spinState.duration;
        // Enhanced easing function for smoother deceleration
        const easeProgress = progress < 0.5
          ? 4 * progress * progress * progress  // Cubic acceleration
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;  // Stronger deceleration
        if (groupRef.current) {
          const baseRotation = (Math.PI / 18) * level;  // Start from level-based rotation
          groupRef.current.rotation.y = baseRotation + (spinState.totalRotation * easeProgress);
        }
      }
    }

    // Update bonus icon animations
    setBonusIcons(prevIcons => 
      prevIcons.map(icon => {
        const elapsed = clockRef.current - icon.startTime;
        
        // Check if bonus has expired
        if (icon.active && elapsed >= icon.duration) {
          return {
            ...icon,
            active: false,
            scale: 1,
            rotation: 0
          };
        }

        // Update active bonus animations
        if (icon.active) {
          const rotationSpeed = 2;
          const targetScale = 1.2;
          const newScale = icon.scale + (targetScale - icon.scale) * deltaTime * 5;
          
          return {
            ...icon,
            rotation: (icon.rotation + deltaTime * rotationSpeed) % (Math.PI * 2),
            scale: newScale
          };
        }

        return icon;
      })
    );

    // Update leaf boost state and countdown
    if (leafBoost.active) {
      const elapsed = clockRef.current - leafBoost.startTime;
      if (elapsed >= leafBoost.duration) {
        setLeafBoost(prev => ({ ...prev, active: false }));
        onLeafBoostUpdate?.(0);  // Notify when boost ends
      } else {
        const timeLeft = leafBoost.duration - elapsed;
        onLeafBoostUpdate?.(timeLeft);  // Update time left
      }
    }
  };

  // Update camera transition in animation loop
  const updateCameraTransition = (deltaTime: number) => {
    if (!cameraTransition || !cameraRef.current) return;

    const elapsed = clockRef.current - cameraTransition.startTime;
    const progress = Math.min(elapsed / cameraTransition.duration, 1);

    // Smooth easing function
    const eased = 1 - Math.pow(1 - progress, 3);  // Cubic ease-out

    // Calculate orbit position during growth
    if (growthBounce) {
      const growthProgress = (clockRef.current - growthBounce.startTime) / GROWTH_DURATION;
      const orbitAngle = growthProgress * Math.PI * 2 * CAMERA_ORBIT_SPEED;
      
      // Calculate camera position based on orbit
      const radius = cameraTransition.targetPosition.z;  // Use target distance as radius
      const newX = Math.sin(orbitAngle) * radius;
      const newZ = Math.cos(orbitAngle) * radius;
      
      // Update camera position while maintaining height
      cameraRef.current.position.set(
        newX,
        cameraTransition.targetPosition.y,
        newZ
      );
      
      // Make camera look at tree center
      cameraRef.current.lookAt(0, 0, 0);
    } else {
      // Normal transition when not growing
      cameraRef.current.position.lerpVectors(
        cameraTransition.startPosition,
        cameraTransition.targetPosition,
        eased
      );
    }

    // End transition when complete
    if (progress >= 1 && !growthBounce) {
      setCameraTransition(null);
      currentCameraConfig.current = getCameraConfig(getModelScale().overall);
    }
  };

  // Add hitbox dimensions calculation
  const getHitboxDimensions = useCallback(() => {
    const scale = getModelScale();
    const baseRadius = 2.0;  // Wide enough to cover the tree's crown
    const baseHeight = BASE_TREE_HEIGHT;
    
    return {
      radius: baseRadius * scale.overall,
      height: baseHeight * scale.overall * 1.2  // 20% taller than tree height
    };
  }, [getModelScale]);

  // Add a helper function to force collect items
  const forceCollectItem = (item: Collectible, camera: THREE.Camera) => {
    if (item.isCollecting) return item;
    
    // For timeout animation, we don't need target position
    if (item.stoppedTime > PHYSICS.AUTO_COLLECT_DELAY || 
        item.position[1] < PHYSICS.MIN_VALID_HEIGHT || 
        Math.abs(item.position[0]) > PHYSICS.MAX_VALID_DISTANCE || 
        Math.abs(item.position[2]) > PHYSICS.MAX_VALID_DISTANCE) {
      return {
        ...item,
        isCollecting: true,
        collectionStartTime: clockRef.current,
        initialPosition: [...item.position] as Vec3,
        targetPosition: [...item.position] as Vec3,
        animationType: 'timeout' as const
      };
    }

    // Regular collection animation
    const targetPos = new THREE.Vector3()
      .addVectors(
        camera.position,
        new THREE.Vector3(0, cameraConfig.distance * 0.8, -cameraConfig.distance * 0.3)
      );

    // Call onClick for coins here too
    if (item.type === 'coin') {
      onClick();
    }

    return {
      ...item,
      isCollecting: true,
      collectionStartTime: clockRef.current,
      initialPosition: [...item.position] as Vec3,
      targetPosition: [targetPos.x, targetPos.y, targetPos.z] as Vec3,
      animationType: 'collect' as const
    };
  };

  // Add this after other model loading
  const fenceModel = useGLTFModel('/models/decorations/low_poly_wooden_fence.glb');

  // Add this after other constants
  const GROUND_RADIUS = 15;
  // Each fence piece is about 2 units wide when scaled at 0.8
  // Circumference = 2 * PI * radius
  // Number of segments = circumference / (fence piece width)
  const FENCE_SCALE = 0.8;
  const FENCE_PIECE_WIDTH = 2 * FENCE_SCALE;  // 2 units * scale
  const FENCE_RADIUS = GROUND_RADIUS * 0.85;  // Make fence radius 85% of ground radius
  const FENCE_CIRCUMFERENCE = 2 * Math.PI * FENCE_RADIUS;
  const FENCE_SEGMENTS = Math.floor(FENCE_CIRCUMFERENCE / FENCE_PIECE_WIDTH);  // This will give us evenly spaced pieces
  const FENCE_Y_OFFSET = -1;  // Add this constant for fence height adjustment

  // Add this inside the Tree3D component, before the return statement
  const renderFence = () => {
    if (!fenceModel) return null;

    const fencePieces = [];
    for (let i = 0; i < FENCE_SEGMENTS; i++) {
      const angle = (i / FENCE_SEGMENTS) * Math.PI * 2;
      const x = Math.sin(angle) * FENCE_RADIUS;
      const z = Math.cos(angle) * FENCE_RADIUS;
      
      // Calculate rotation to face center
      const rotation = angle + Math.PI / 2;

      fencePieces.push(
        <primitive
          key={`fence-${i}`}
          object={fenceModel.scene.clone()}
          position={[x, FENCE_Y_OFFSET, z]}
          rotation={[0, rotation, 0]}
          scale={[FENCE_SCALE, FENCE_SCALE, FENCE_SCALE]}
        />
      );
    }
    return fencePieces;
  };

  useEffect(() => {
    if (modelRef.current) {
      modelRef.current.traverse((child: THREE.Object3D) => {
        // Mark the entire model and all its children as tree parts
        child.userData.isTreePart = true;
        
        if (child instanceof THREE.Mesh) {
          // Apply scaling to trunk/stem parts
          const name = child.name.toLowerCase();
          if (name.includes('trunk') || name.includes('stem')) {
            const scale = getModelScale();
            child.scale.set(scale.trunk, scale.overall, scale.trunk);
          }
          
          // Clone and update materials
          if (child.material) {
            child.material = child.material.clone();
            if (name.includes('leaf')) {
              child.material.color = new THREE.Color(customization.leafColor);
            } else if (name.includes('trunk') || name.includes('stem')) {
              child.material.color = new THREE.Color(customization.trunkColor);
            }
          }
        }
      });
    }
  }, [customization.leafColor, customization.trunkColor, getModelScale]);

  return (
    <>
      {/* Add sky color and clouds */}
      <color attach="background" args={["#4169E1"]} /> {/* Royal Blue */}
      
      {/* Add rotating clouds */}
      <group ref={cloudsRef} rotation={[0, 0, 0]} position={[0, 15, 0]}>
        {Array.from({ length: 8 }).map((_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          const radius = 20 + Math.random() * 10;
          return (
            <mesh
              key={`cloud-${i}`}
              position={[
                Math.cos(angle) * radius,
                Math.random() * 5,
                Math.sin(angle) * radius
              ]}
              rotation={[Math.PI / 2, 0, Math.random() * Math.PI * 2]}
              scale={[8 + Math.random() * 4, 8 + Math.random() * 4, 0.1]}
            >
              <planeGeometry />
              <meshStandardMaterial
                color="#FFFFFF"
                transparent
                opacity={0.6}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          );
        })}
      </group>

      <PerspectiveCamera
        ref={cameraRef}
        makeDefault
        position={[0, currentCameraConfig.current.height, currentCameraConfig.current.distance]}
        fov={35}
        near={0.1}
        far={1000}
      />
      
      <OrbitControls 
        enabled={false}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={Math.PI / 3}
      />

      {/* Add lights back */}
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[5, 15, 5]}
        intensity={1.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={0.1}
        shadow-camera-far={50}
      />
      
      <group 
        ref={groupRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={handleClick}
        position={[0, -2.2, 0]}
      >
        {/* Add invisible hitbox cylinder */}
        <mesh
          userData={{ isTreePart: true }}
          position={[0, getHitboxDimensions().height / 2, 0]}
        >
          <cylinderGeometry args={[
            getHitboxDimensions().radius,
            getHitboxDimensions().radius,
            getHitboxDimensions().height,
            8
          ]} />
          <meshBasicMaterial
            transparent
            opacity={0}
            side={THREE.DoubleSide}
          />
        </mesh>

        <mesh
          receiveShadow 
          geometry={groundGeometry} 
          material={groundMaterial} 
          rotation={[-Math.PI / 2, 0, 0]} 
          position={[0, 0, 0]}
        />

        {/* Ground decorations */}
        {groundDecorations.map((decoration, index) => (
          decoration.type === 'rock' ? (
            <mesh
              key={`rock-${index}`}
              geometry={rockGeometry}
              material={rockMaterial}
              position={[
                decoration.position[0] * 0.7,
                decoration.position[1],
                decoration.position[2] * 0.7
              ]}
              rotation={decoration.rotation}
              scale={decoration.scale}
              castShadow
              receiveShadow
            />
          ) : (
            <mesh
              key={`grass-${index}`}
              geometry={grassGeometry}
              material={grassMaterial}
              position={[
                decoration.position[0] * 0.7,
                decoration.position[1],
                decoration.position[2] * 0.7
              ]}
              rotation={decoration.rotation}
              scale={decoration.scale}
              castShadow
              receiveShadow
            />
          )
        ))}

        {/* Tree Models with scaling and click handling */}
        <ModelLoader>
          <Suspense fallback={null}>
            <TreeModels type={customization.treeType || 'maple'} />
          </Suspense>
        </ModelLoader>

        {/* Generated branches and leaves with click handling */}
        {!(growthStage === 'sapling' && (customization.treeType === 'maple' || customization.treeType === 'oak' || 
          customization.treeType === 'birch' || customization.treeType === 'pine')) && 
         !(growthStage === 'young' && customization.treeType === 'pine') && (
          <group>
            {/* Branches for saplings */}
            {growthStage === 'sapling' && customization.treeType !== 'pine' && (
              generateSaplingBranches(currentTreeHeight).map((branch, index) => (
                <mesh
                  key={`branch-${index}`}
                  position={branch.position}
                  rotation={branch.rotation}
                  scale={branch.scale}
                  castShadow
                  userData={{ isTreePart: true }}
                >
                  <cylinderGeometry args={[1, 1, 1, 4]} />
                  <meshStandardMaterial
                    color={customization.trunkColor}
                    roughness={1.0}
                    metalness={0}
                    flatShading={true}
                  />
                </mesh>
              ))
            )}

            {/* Leaves with click handling */}
            {leafData.map((leaf, i) => (
              <mesh
                key={`leaf-${i}`}
                position={leaf.position}
                scale={leaf.scale}
                rotation={leaf.rotation}
                castShadow
                userData={{ isTreePart: true }}
              >
                {customization.treeType === 'pine' ? (
                  <coneGeometry args={[1, 1, 8]} />
                ) : (
                  <primitive object={leafGeometry} />
                )}
                <meshStandardMaterial
                  color={leaf.color}
                  roughness={1.0}
                  metalness={0}
                  flatShading={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
          </group>
        )}

        {/* Coins with low-poly look */}
        {collectibles.map(item => {
          // Add debug logging for coin creation
          console.log('Creating collectible:', item);
          
          return (
            <mesh
              key={item.id}
              position={item.position}
              scale={item.type === 'leaf' ? 0.8 : 1}
              rotation={item.type === 'leaf' ? 
                [-Math.PI / 2, item.rotation, item.tilt * 2] : 
                [item.tilt, item.rotation, 0.5]}
              userData={{ 
                itemId: item.id, 
                id: item.id,
                type: item.type,
                isCollectible: true
              }}
              castShadow={item.castShadow !== false}
              receiveShadow
              onClick={(event) => {
                event.stopPropagation();
                if (!isDragging) {
                  console.log('Coin clicked:', event.object.userData);
                  collectItem(item.id, event.camera);
                }
              }}
              onPointerOver={(event) => {
                event.stopPropagation();
                if (!isDragging && !item.isCollecting) {
                  console.log('Coin hovered:', event.object.userData);
                  collectItem(item.id, event.camera);
                }
              }}
            >
              {item.type === 'coin' ? (
                <cylinderGeometry args={[PHYSICS.COIN_RADIUS, PHYSICS.COIN_RADIUS, PHYSICS.COIN_HEIGHT, 8]} />
              ) : (
                <primitive object={leafGeometry} />
              )}
              <meshStandardMaterial 
                color={item.type === 'coin' ? "#FFD700" : item.color}
                metalness={item.type === 'coin' ? 1.0 : 0}
                roughness={item.type === 'coin' ? 0.2 : 0.8}
                emissive={item.type === 'coin' ? "#FFD700" : "#000000"}
                emissiveIntensity={item.type === 'coin' ? 0.8 : 0}
                flatShading={true}
                transparent={item.isCollecting}
                opacity={item.isCollecting ? (item.opacity ?? 1) : 1}
                side={THREE.DoubleSide}
                depthWrite={!item.isCollecting}
              />
            </mesh>
          );
        })}

        {renderFence()}
      </group>
    </>
  );
} 