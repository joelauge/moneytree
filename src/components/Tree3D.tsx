import React, { useRef, useState, useEffect, useMemo, Suspense, useCallback } from 'react';
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { TreeCustomizationOptions } from '../game/components/TreeCustomization';
import { ThreeEvent } from '@react-three/fiber';
import { useGLTFModel, ModelLoader } from '../game/utils/modelLoader';
import yard1 from '../game/assets/yard1.mp3';
import coin1 from '../game/assets/coin1.mp3';
import coin2 from '../game/assets/coin2.mp3';
import coin3 from '../game/assets/coin3.mp3';
import leaf1 from '../game/assets/leaf1.mp3';
import leaf2 from '../game/assets/leaf2.mp3';
import coincollect1 from '../game/assets/coincollect1.mp3';
import coincollect2 from '../game/assets/coincollect2.mp3';
import { useFrame, useThree } from '@react-three/fiber';
import { useSoundSettings } from '../hooks/useSoundSettings';

interface Tree3DProps {
  level: number;
  onClick: () => void;
  customization: TreeCustomizationOptions;
  coinsCollected?: number;  // Add to track total coins collected
  onBonusActivated?: (type: 'multiplier' | 'autoCollect' | 'fastGrow') => void;  // Callback for bonus activation
  onLeafBoostUpdate?: (timeLeft: number) => void;  // Add callback for leaf boost updates
  onPerformanceStats?: (stats: { fps: number; collectiblesCount: number; memoryUsage: number }) => void;  // Performance stats callback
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
  animationType?: 'collect' | 'timeout' | 'hoverPickup';  // Add this field
  castShadow?: boolean;  // Add this property
  hasPlayedBounceSound?: boolean;  // Track if bounce sound has been played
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
  GRAVITY: 9.81 * 2,  // Reduced from 6x to 2x for more realistic falling
  AIR_RESISTANCE: 0.15,  // Increased air resistance for better physics
  RESTITUTION: 0.4,  // Increased bounce factor for more realistic bouncing
  STATIC_FRICTION: 0.3,  // Much stronger static friction - coins stop quickly
  ROLLING_FRICTION: 0.5,  // Much stronger rolling friction - coins slow down fast
  FRICTION_THRESHOLD: 0.5,  // Reduced friction threshold
  STOP_THRESHOLD: 0.02,  // Much lower stop threshold - coins stop very quickly
  COIN_RADIUS: 0.15,  // Reduced from 0.35 to make coins smaller and more realistic
  COIN_HEIGHT: 0.1,   // Reduced from 0.2 to make coins thinner and more realistic
      COLLECTION_DURATION: 6.0,  // Increased to 6.0 seconds for very slow collection animation
  COLLECTION_EASING: 2,
  COLLECTION_ROTATION_SPEED: 1,
  PICKUP_BURST_MS: 180, // short burst before flight when hover-picking up
  HOVER_PICKUP_DURATION: 0.2, // 200ms for hover pickup animation
  ANGULAR_DAMPING: 0.9,  // Increased angular damping for better rotation
  COIN_MASS: 1.0,  // Mass for realistic coin physics
  COLLISION_THRESHOLD: 0.01,
  TIPPING_TORQUE: 4.0,  // Reduced tipping torque for more realistic tipping
  GROUND_NORMAL: [0, 1, 0] as Vec3,
  AUTO_COLLECT_DELAY: 3.0,  // Increased to 3.0 seconds so coins stay longer
  GROUND_OFFSET: 0.1,      // Reduced to single consistent ground level
  MAX_LIFETIME: 15.0,  // Increased to 15.0 seconds so coins stay longer
  COLLECTION_RADIUS: 5.0,
  MIN_VALID_HEIGHT: -10,  // Minimum valid height before forcing collection
  MAX_VALID_DISTANCE: 30, // Maximum valid distance from center before forcing collection
  STUCK_VELOCITY_THRESHOLD: 0.01,  // Velocity threshold for detecting stuck coins
  STUCK_TIME_THRESHOLD: 5.0,  // Increased to 5.0 seconds so coins stay longer
  COLLISION_RADIUS: 0.25,  // Increased for better coin-to-coin interaction
  MAX_COLLECTIBLES: 50,  // Maximum number of collectibles to prevent memory leaks
  COIN_BOUNCINESS: 0.05,  // Much less bouncy - coins lose more energy
  COIN_FRICTION: 0.95,  // Much more friction between coins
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

// Calculate a robust third-person camera framing using bounding sphere
const getCameraConfig = (scale: number) => {
  // Keep defaults; actual framing uses frameTreeThirdPerson
  return { distance: 6, height: 3, fov: 60 };
};

// Function to center the tree in the camera view
const centerTreeInView = (groupRef: React.RefObject<THREE.Group>, camera: THREE.Camera) => {
  if (!groupRef.current || !camera) return;
  
  // Calculate the tree's bounding box
  const treeGroup = groupRef.current;
  const boundingBox = new THREE.Box3().setFromObject(treeGroup);
  
  // Get the center of the tree's bounding box
  const treeCenter = boundingBox.getCenter(new THREE.Vector3());
  
  // Calculate the camera's current look direction
  const cameraDirection = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  
  // Calculate the distance from camera to tree center
  const cameraToTree = treeCenter.clone().sub(camera.position);
  const distance = cameraToTree.length();
  
  // Calculate where the camera should look to center the tree
  const targetLookDirection = cameraToTree.normalize();
  
  // Calculate the angle between current look direction and target direction
  const angle = cameraDirection.angleTo(targetLookDirection);
  
  // If the tree is significantly off-center (more than 5 degrees), adjust camera
  if (angle > 0.1) { // About 5.7 degrees
    console.log('Centering tree in view - angle:', angle * (180 / Math.PI), 'degrees');
    
    // Calculate the rotation needed to center the tree
    const rotationAxis = new THREE.Vector3().crossVectors(cameraDirection, targetLookDirection).normalize();
    const rotationMatrix = new THREE.Matrix4().makeRotationAxis(rotationAxis, angle);
    
    // Apply the rotation to the camera
    camera.quaternion.multiply(new THREE.Quaternion().setFromRotationMatrix(rotationMatrix));
    camera.lookAt(treeCenter);
  }
};

// Load tree models
const TreeModels: React.FC<{ type: string }> = ({ type }) => {
  try {
    const model = useGLTFModel(`/models/trees/sapling_${type}.glb`);
    
    // Add null checks to prevent undefined errors
    if (!model || !model.scene) {
      console.warn(`Model or model.scene is undefined for type: ${type}`);
      return null;
    }
    
    return <primitive object={model.scene} frustumCulled={false} castShadow receiveShadow />;
  } catch (error) {
    console.error(`Error loading ${type} model:`, error);
    return null;
  }
};

export default function Tree3D({ level, onClick, customization, coinsCollected = 0, onBonusActivated, onLeafBoostUpdate, onPerformanceStats, transitionMode = 'none' as 'none' | 'rotate' }: Tree3DProps & { transitionMode?: 'none' | 'rotate' }) {
  const { settings } = useSoundSettings();
  const { camera } = useThree();
  
  const groupRef = useRef<THREE.Group>(null);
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
  const GROWTH_DURATION = 2.0;
  const GROWTH_DECAY = 1.2;
  const [spinState, setSpinState] = useState<SpinState | null>(null);
  const SPIN_DURATION = 0.8;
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

  // Debug logging
  console.log('Tree3D component rendering with:', {
    level,
    customization,
    coinsCollected,
    camera: camera ? 'Camera exists' : 'No camera',
    collectiblesCount: collectibles.length,
    collectibles: collectibles.map(item => item ? { id: item.id, type: item.type } : 'null')
  });
  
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
          // Only play if environment sounds are enabled
          if (settings.environmentSounds) {
            bgMusic.play().catch(err => {
              console.error('Background music autoplay failed:', err);
              // Add a click handler to start music on user interaction
              const startAudio = () => {
                if (settings.environmentSounds) {
                  bgMusic.play().catch(console.error);
                }
                document.removeEventListener('click', startAudio);
                document.removeEventListener('touchstart', startAudio);
              };
              document.addEventListener('click', startAudio);
              document.addEventListener('touchstart', startAudio);
            });
          }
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
  }, [settings.environmentSounds, isAudioInitialized]);

  // Handle background music based on environment sounds setting
  useEffect(() => {
    console.log('Environment sounds setting changed to:', settings.environmentSounds);
    if (!backgroundMusicRef.current) return;
    try {
      if (settings.environmentSounds) {
        // Ensure user gesture gate is passed: resume on next interaction if needed
        const tryPlay = async () => {
          try {
            await backgroundMusicRef.current!.play();
          } catch (err) {
            console.warn('Autoplay blocked, waiting for user gesture to start bgm');
            const startAudio = () => {
              backgroundMusicRef.current?.play().catch(() => {});
              document.removeEventListener('click', startAudio);
              document.removeEventListener('touchstart', startAudio);
            };
            document.addEventListener('click', startAudio, { once: true });
            document.addEventListener('touchstart', startAudio, { once: true });
          }
        };
        tryPlay();
      } else {
        backgroundMusicRef.current.pause();
      }
    } catch (e) {
      console.error('Background music toggle error:', e);
    }
  }, [settings.environmentSounds]);

  // Function to play random coin sound
  const playRandomCoinSound = useCallback(() => {
    console.log('playRandomCoinSound called, settings.coinSounds:', settings.coinSounds, 'coinSoundsRef.current.length:', coinSoundsRef.current.length);
    
    if (!settings.coinSounds || coinSoundsRef.current.length === 0) {
      console.log('Coin sounds disabled or not initialized');
      return;
    }
    
    const randomIndex = Math.floor(Math.random() * coinSoundsRef.current.length);
    const base = coinSoundsRef.current[randomIndex];
    const sound = base.cloneNode(true) as HTMLAudioElement;
    sound.volume = 0.5;
    sound.currentTime = 0; // Reset to start
    console.log('Playing coin sound, index:', randomIndex);
    sound.play().catch(err => console.log('Coin sound playback failed:', err));
  }, [settings.coinSounds]);

  const playRandomCoinCollectSound = useCallback(() => {
    console.log('playRandomCoinCollectSound called, settings.coinSounds:', settings.coinSounds, 'coinCollectSoundsRef.current.length:', coinCollectSoundsRef.current.length);
    
    if (!settings.coinSounds || coinCollectSoundsRef.current.length === 0) {
      console.log('Coin collection sounds disabled or not initialized');
      return;
    }
    
    console.log('Attempting to play coin collection sound...');
    const randomIndex = Math.floor(Math.random() * coinCollectSoundsRef.current.length);
    const sound = coinCollectSoundsRef.current[randomIndex].cloneNode(true) as HTMLAudioElement;
    sound.volume = 0.5;
    sound.currentTime = 0;
    sound.play().catch(err => console.error('Coin collect sound failed:', err));
  }, [settings.coinSounds]);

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
  
  // Debug camera configuration
  console.log('Camera configuration:', cameraConfig);
  console.log('Model scale:', getModelScale());
  console.log('Growth stage:', growthStage);
  console.log('Current tree height:', currentTreeHeight);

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

    let leaves = Array.from({ length: leafConfig.sections }, (_, i) => {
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

    // Clamp any leaf positions so they never float above the canopy
    const maxY = currentTreeHeight * 0.95;
    const minY = 0.1;
    leaves = leaves.map(ld => ({
      ...ld,
      position: [ld.position[0], Math.min(maxY, Math.max(minY, ld.position[1])), ld.position[2]] as [number, number, number]
    }));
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

    // Add random initial rotation and tilt for more realistic physics
    const initialRotation = Math.random() * Math.PI * 2;
    // For coins, start them standing upright (90 degrees) with slight random variation
    const initialTilt = type === 'coin' 
      ? Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.2  // Standing upright with slight random tilt
      : (Math.random() - 0.5) * Math.PI * 0.3;  // Leaves get random tilt

    return {
      id,
      type,
      position: [...position],
      velocity: [...velocity],
      rotation: initialRotation,
      tilt: initialTilt,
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
    
    console.log('Spawning coins:', { numCoins, leafBoostActive: leafBoost.active });
    
    for (let i = 0; i < numCoins; i++) {
      let spawnPosition: Vec3;
      let attempts = 0;
      const maxAttempts = 20;  // Increased attempts
      
      // Try to find a guaranteed visible spawn position
      do {
        // Spawn coins in a ring around the tree at a safe distance
        const minDistance = 0.3;  // Reduced minimum distance - closer to tree center
        const maxDistance = 0.8;  // Reduced maximum distance - closer to tree center
        const distance = minDistance + Math.random() * (maxDistance - minDistance);
        
        // Random angle around the tree (prefer front half)
        const angleRange = Math.PI;  // 180 degrees (front half)
        const angleOffset = Math.PI / 2;  // Start from front (positive Z)
        const angle = angleOffset + (Math.random() - 0.5) * angleRange;
        
        // Calculate position in a ring around the tree
        const x = Math.cos(angle) * distance;
        const z = Math.sin(angle) * distance;
        const y = currentTreeHeight * 0.8 + Math.random() * 0.5;  // Height above tree
        
        spawnPosition = [x, y, z];
        
        // Validate spawn position is in guaranteed visible area
        const distanceFromCenter = Math.sqrt(spawnPosition[0]**2 + spawnPosition[2]**2);
        const isInFront = spawnPosition[2] > 0.1;  // Reduced requirement - allow coins closer to tree center
        const isVisible = distanceFromCenter >= minDistance && distanceFromCenter <= maxDistance && isInFront;
        
        if (isVisible) break;
        attempts++;
      } while (attempts < maxAttempts);
      
      // Use full 360-degree range for spawn angle with more variation
      const angle = Math.random() * Math.PI * 2;
      const initialSpeed = 0.5 + Math.random() * 0.3;  // Much slower initial speed for more realistic physics
      const upwardVelocity = 1.0 + Math.random() * 0.8;  // Reduced upward velocity for more realistic arc
      const horizontalVelocity = initialSpeed + Math.random() * 0.3;  // Reduced horizontal velocity for less distance
      
      const coinVelocity: Vec3 = [
        Math.cos(angle) * horizontalVelocity,
        upwardVelocity,
        Math.sin(angle) * horizontalVelocity
      ];

      const coin = createCollectible('coin', spawnPosition, coinVelocity);
      if (coin) {
        // Add random initial rotation and tilt for more realistic physics
        coin.rotation = Math.random() * Math.PI * 2;  // Random initial rotation
        coin.tilt = (Math.random() - 0.5) * Math.PI * 0.3;  // Reduced tilt for stability
        newCoins.push(coin);
        console.log('Created coin:', { 
          id: coin.id, 
          position: coin.position, 
          velocity: coin.velocity, 
          rotation: coin.rotation, 
          tilt: coin.tilt,
          distanceFromCenter: Math.sqrt(coin.position[0]**2 + coin.position[2]**2),
          isInFront: coin.position[2] > 0,
          spawnAttempts: attempts + 1
        });
      }
    }
    
    if (newCoins.length > 0) {
      collectiblesRef.current = [...collectiblesRef.current, ...newCoins];
      setCollectibles(collectiblesRef.current);
      console.log('Added coins to scene. Total collectibles:', collectiblesRef.current.length);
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
    const item = collectibles.find(c => c.id === itemId);
    if (!item || item.isCollecting) return;

    console.log('Collecting item:', { id: itemId, type: item.type, position: item.position });

    // Play sound effects based on settings
    if (item.type === 'coin') {
      if (settings.coinSounds && coinCollectSoundsRef.current.length > 0) {
        const randomSound = coinCollectSoundsRef.current[Math.floor(Math.random() * coinCollectSoundsRef.current.length)];
        if (randomSound) {
          randomSound.currentTime = 0;
          randomSound.play().catch(err => console.error('Failed to play coin collect sound:', err));
        }
      }
    } else if (item.type === 'leaf') {
      if (settings.environmentSounds && leafSoundsRef.current.length > 0) {
        const randomSound = leafSoundsRef.current[Math.floor(Math.random() * leafSoundsRef.current.length)];
        if (randomSound) {
          randomSound.currentTime = 0;
          randomSound.play().catch(err => console.error('Failed to play leaf sound:', err));
        }
      }
    }

    // Set collection state
    item.isCollecting = true;
    item.collectionStartTime = Date.now();
    item.initialPosition = [...item.position];
    
    // Hover pickup animation - fly up and fade out in 200ms
    const flyUpHeight = item.position[1] + 3; // Fly up 3 units
    item.targetPosition = [item.position[0], flyUpHeight, item.position[2]];
    item.castShadow = false;
    
    console.log('Hover pickup animation target:', {
      initial: item.initialPosition,
      target: item.targetPosition,
      itemId: item.id
    });
    item.animationType = 'hoverPickup';

    // Update collectibles state
    setCollectibles(prev => [...prev]);

    // Call onClick callback
    onClick();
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
    console.log('Event intersections:', event.intersections);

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
        console.log('Clicked tree part, spawning items...');
        setShakeState({ startTime: clockRef.current, intensity: 1.0 });
        
        // Center the tree in view when clicked
        centerTreeInView(groupRef, event.camera);
        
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
    
    console.log('No collectible or tree part clicked');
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
      // Swipe-based auto-collection: collect any intersected collectible
      const hit = event.intersections.find(intersect => intersect.object.userData.itemId);
      if (hit) {
        const itemId = hit.object.userData.itemId;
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

  // Compute bounding box of the tree and move camera so the entire box fits
  const frameTreeToView = useCallback((padding: number = 1.2, useTransition: boolean = true) => {
    if (!groupRef.current || !cameraRef.current) return;
    const treeGroup = groupRef.current;
    const cam = cameraRef.current;

    // Compute bounding box in world space
    const bbox = new THREE.Box3().setFromObject(treeGroup);
    const size = bbox.getSize(new THREE.Vector3());
    const center = bbox.getCenter(new THREE.Vector3());

    // Keep the absolute middle (x,y) of the tree centered in view
    const fov = THREE.MathUtils.degToRad(cam.fov);
    const aspect = window.innerWidth / window.innerHeight;
    const halfHeight = (size.y * 0.5) * padding;
    const halfWidth = (size.x * 0.5) * padding;

    const distanceForHeight = halfHeight / Math.tan(fov / 2);
    const distanceForWidth = halfWidth / (Math.tan(fov / 2) * aspect);
    const distance = Math.max(distanceForHeight, distanceForWidth);

    const targetPos = new THREE.Vector3(center.x, center.y, center.z + distance);

    if (useTransition) {
      setCameraTransition({
        startPosition: cam.position.clone(),
        targetPosition: targetPos,
        startTime: clockRef.current,
        duration: 1.0
      });
    } else {
      cam.position.copy(targetPos);
      cam.lookAt(center);
    }
  }, []);

  // Third-person framing with fixed elevation and FOV; robust against mis-sized children
  const frameTreeThirdPerson = useCallback((padding: number = 1.15, elevationDeg: number = 28, useTransition: boolean = true) => {
    if (!groupRef.current || !cameraRef.current) return;
    const obj = groupRef.current;
    const cam = cameraRef.current;
    const bbox = new THREE.Box3().setFromObject(obj);
    const center = bbox.getCenter(new THREE.Vector3());
    const sphere = bbox.getBoundingSphere(new THREE.Sphere());
    const fov = 60; // tighter, less distortion
    cam.fov = fov;
    cam.updateProjectionMatrix();
    const fovRad = THREE.MathUtils.degToRad(fov);
    const R = (sphere.radius || 2) * padding;
    const distance = R / Math.sin(fovRad / 2);
    const elev = THREE.MathUtils.degToRad(elevationDeg);
    const offset = new THREE.Vector3(0, Math.sin(elev) * distance, Math.cos(elev) * distance);
    const target = center.clone();
    const targetPos = target.clone().add(offset);
    if (useTransition) {
      setCameraTransition({ startPosition: cam.position.clone(), targetPosition: targetPos, startTime: clockRef.current, duration: 0.8 });
    } else {
      cam.position.copy(targetPos);
      cam.lookAt(target);
    }
  }, []);

  // Update useEffect for level changes to reframe camera based on bounding box
  useEffect(() => {
    if (level > prevLevelRef.current) {
      // Store current scale before growth
      prevScaleRef.current = groupRef.current?.scale.x || 1;
      
      // Robust third-person framing
      setTimeout(() => frameTreeThirdPerson(1.1, 28, true), 50);
      
      // Center the tree in view after level upgrade
      if (cameraRef.current) {
        // Use setTimeout to ensure the tree has updated before centering
        setTimeout(() => {
          centerTreeInView(groupRef, cameraRef.current!);
        }, 100);
      }
      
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
  }, [level, TOTAL_ROTATION, spawnCelebrationCoins, frameTreeThirdPerson, cameraConfig.distance, getModelScale]);

  // Physics timestep constants
  const TIMESTEP = 1/60;
  const MAX_STEPS = 5;
  const lastTime = useRef(0);

  useFrame((state, delta) => {
    clockRef.current = state.clock.getElapsedTime();
    
    // Update performance stats
    const updatePerformanceStats = () => {
      const now = performance.now();
      frameCountRef.current++;
      
      if (now - lastFpsUpdateRef.current >= 1000) { // Update every second
        const fps = Math.round((frameCountRef.current * 1000) / (now - lastFpsUpdateRef.current));
        const collectiblesCount = collectiblesRef.current.length;
        const memoryUsage = collectiblesCount * 100; // Rough estimate in bytes
        
        const newStats = {
          fps,
          collectiblesCount,
          memoryUsage,
          lastUpdate: now
        };
        
        setPerformanceStats(newStats);
        
        // Call the callback to expose stats to parent component
        if (onPerformanceStats) {
          onPerformanceStats({
            fps,
            collectiblesCount,
            memoryUsage
          });
        }
        
        frameCountRef.current = 0;
        lastFpsUpdateRef.current = now;
        
        // Log performance warnings
        if (collectiblesCount > PHYSICS.MAX_COLLECTIBLES * 0.8) {
          console.warn(`High collectibles count: ${collectiblesCount}/${PHYSICS.MAX_COLLECTIBLES}`);
        }
        if (fps < 30) {
          console.warn(`Low FPS detected: ${fps}`);
        }
      }
    };
    
    updatePerformanceStats();
    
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
    // Performance monitoring update
    frameCountRef.current++;
    
    // Create a Set of IDs that should be removed
    const idsToRemove = new Set<number>();
    let stuckItemsCount = 0;
    let collectingItemsCount = 0;
    
    // First pass: mark items for removal with more aggressive cleanup
    collectiblesRef.current.forEach(item => {
      // Check for stuck items (items that have been collecting too long)
      if (item.isCollecting && clockRef.current - item.collectionStartTime >= PHYSICS.COLLECTION_DURATION) {
        idsToRemove.add(item.id);
        collectingItemsCount++;
      }
      
      // Check for items that are out of bounds or too old
      if (!item.position || 
          item.position[1] < PHYSICS.MIN_VALID_HEIGHT || 
          Math.abs(item.position[0]) > PHYSICS.MAX_VALID_DISTANCE || 
          Math.abs(item.position[2]) > PHYSICS.MAX_VALID_DISTANCE ||
          (clockRef.current - item.spawnTime) > PHYSICS.MAX_LIFETIME * 1000) {
        idsToRemove.add(item.id);
      }
      
              // Check for stuck items (low velocity for too long)
        if (!item.isCollecting && item.stoppedTime > PHYSICS.STUCK_TIME_THRESHOLD) {
          const velocity = Math.sqrt(
            item.velocity[0] * item.velocity[0] + 
            item.velocity[1] * item.velocity[1] + 
            item.velocity[2] * item.velocity[2]
          );
          if (velocity < PHYSICS.STUCK_VELOCITY_THRESHOLD) {
            idsToRemove.add(item.id);
            stuckItemsCount++;
          }
        }
        
        // Force stop coins that have been moving too long
        if (!item.isCollecting && (clockRef.current - item.spawnTime) > 8.0) {
          const velocity = Math.sqrt(
            item.velocity[0] * item.velocity[0] + 
            item.velocity[1] * item.velocity[1] + 
            item.velocity[2] * item.velocity[2]
          );
          if (velocity < 0.05) { // If moving very slowly after 8 seconds, force stop
            item.velocity[0] = 0;
            item.velocity[1] = 0;
            item.velocity[2] = 0;
            item.stoppedTime = PHYSICS.AUTO_COLLECT_DELAY + 0.1; // Force auto-collect
          }
        }
    });

    // Emergency cleanup: if we have too many collectibles, remove the oldest ones
    if (collectiblesRef.current.length > PHYSICS.MAX_COLLECTIBLES) {
      const itemsToRemove = collectiblesRef.current.length - PHYSICS.MAX_COLLECTIBLES;
      const sortedByAge = [...collectiblesRef.current]
        .sort((a, b) => a.spawnTime - b.spawnTime)
        .slice(0, itemsToRemove);
      
      sortedByAge.forEach(item => {
        idsToRemove.add(item.id);
      });
      
      console.warn(`Emergency cleanup: removed ${itemsToRemove} old collectibles`);
    }

    // Log cleanup statistics
    if (stuckItemsCount > 0 || collectingItemsCount > 0) {
      console.log(`Cleanup: ${stuckItemsCount} stuck items, ${collectingItemsCount} collecting items, ${idsToRemove.size} total to remove`);
    }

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
            rotation: item.rotation,  // Keep original rotation, no spinning
            castShadow: opacity > 0.1  // Disable shadow when nearly invisible
          };
        } else if (item.animationType === 'hoverPickup') {
          // Hover pickup animation - fly up and fade out in 200ms
          const hoverProgress = Math.min(collectionTime / (PHYSICS.HOVER_PICKUP_DURATION * 1000), 1);
          const newPosition: Vec3 = [
            item.initialPosition[0] + (item.targetPosition[0] - item.initialPosition[0]) * hoverProgress,
            item.initialPosition[1] + (item.targetPosition[1] - item.initialPosition[1]) * hoverProgress,
            item.initialPosition[2] + (item.targetPosition[2] - item.initialPosition[2]) * hoverProgress
          ];
          
          const opacity = Math.max(0, 1 - hoverProgress);  // Fade out as it flies up
          
          return {
            ...item,
            position: newPosition,
            opacity,
            rotation: item.rotation,  // Keep original rotation, no spinning
            castShadow: false  // No shadow during hover pickup
          };
        } else {
          // Enhanced collection animation - fly up to sky with spinning
          const newPosition: Vec3 = [
            item.initialPosition[0] + (item.targetPosition[0] - item.initialPosition[0]) * easedProgress,
            item.initialPosition[1] + (item.targetPosition[1] - item.initialPosition[1]) * easedProgress,
            item.initialPosition[2] + (item.targetPosition[2] - item.initialPosition[2]) * easedProgress
          ];
          
          // Debug logging for first few frames
          if (progress < 0.1) {
            console.log('Collection animation progress:', {
              progress,
              easedProgress,
              initialY: item.initialPosition[1],
              targetY: item.targetPosition[1],
              currentY: newPosition[1],
              itemId: item.id
            });
          }

            // Add spinning effect during collection
            // Minimize spinning during collection
            const spinAmount = 0; // disable collection spin
            const newRotation = item.rotation + spinAmount;

            // Scale and opacity effects
            const scaleProgress = Math.min(easedProgress * 2, 1);
            const scale = Math.max(0.5, 1 - scaleProgress * 0.5);
            
            const opacityProgress = Math.min(easedProgress * 3, 1);
            const opacity = Math.max(0, 1 - opacityProgress);

            return {
              ...item,
              position: newPosition,
              scale,
              opacity,
              rotation: newRotation,  // Add spinning effect
              castShadow: false  // Keep shadows off during pickup animation
            };
          }
        }

        // Regular physics update for non-collecting items
        const velocity = Math.sqrt(
          item.velocity[0] * item.velocity[0] + 
          item.velocity[1] * item.velocity[1] + 
          item.velocity[2] * item.velocity[2]
        );

        // Check for stuck coins (moved this check earlier for better performance)
        if (velocity < PHYSICS.STUCK_VELOCITY_THRESHOLD && 
            item.stoppedTime > PHYSICS.STUCK_TIME_THRESHOLD) {
          // Mark for removal instead of calling forceCollectItem
          idsToRemove.add(item.id);
          return item; // Return unchanged item, it will be filtered out
        }

        // Ground collision with proper coin orientation - UNIFIED COLLISION DETECTION
        const coinBottomY = item.position[1] - (PHYSICS.COIN_HEIGHT / 2);
        const isOnGround = coinBottomY <= PHYSICS.GROUND_OFFSET && item.velocity[1] <= 0;
        
        if (isOnGround) {
          // Play collision sound only on first bounce
          const impactSpeed = Math.abs(item.velocity[1]);
          if (impactSpeed > 1.0 && !item.hasPlayedBounceSound) {
            if (item.type === 'coin') {
              console.log('Coin first bounce detected, playing sound... settings.coinSounds:', settings.coinSounds);
              playRandomCoinSound();
              item.hasPlayedBounceSound = true;
            } else if (item.type === 'leaf') {
              playRandomLeafSound();
              item.hasPlayedBounceSound = true;
            }
          }

          // Place coin at ground level with consistent positioning
          const newY = PHYSICS.GROUND_OFFSET + (PHYSICS.COIN_HEIGHT / 2);
          item.position[1] = newY;
          
          const horizontalSpeed = Math.sqrt(
            item.velocity[0] * item.velocity[0] + 
            item.velocity[2] * item.velocity[2]
          );

          // Apply realistic friction when coin is on ground
          if (horizontalSpeed < PHYSICS.STOP_THRESHOLD) {
            item.stoppedTime += deltaTime;
            // Force stop when nearly stopped
            item.velocity[0] = 0;
            item.velocity[2] = 0;
            
            // Auto-collect after delay if stopped
            if (item.stoppedTime > PHYSICS.AUTO_COLLECT_DELAY) {
              idsToRemove.add(item.id);
              return item;
            }
          } else {
            item.stoppedTime = 0;
            // Apply strong rolling friction for moving coins
            item.velocity[0] *= PHYSICS.ROLLING_FRICTION;
            item.velocity[2] *= PHYSICS.ROLLING_FRICTION;
          }

          // Realistic bounce with energy loss and better reactions
          if (item.velocity[1] < 0) {
            const impactSpeed = Math.abs(item.velocity[1]);
            item.velocity[1] = -item.velocity[1] * PHYSICS.RESTITUTION;
            
            // Add dynamic horizontal impulse based on impact speed
            const bounceAngle = Math.random() * Math.PI * 2;
            const bounceForce = impactSpeed * 0.1; // Much stronger bounce force
            item.velocity[0] += Math.cos(bounceAngle) * bounceForce;
            item.velocity[2] += Math.sin(bounceAngle) * bounceForce;
            
            // Add rotation based on bounce impact
            // Reduce random spin on impact
            item.rotation += impactSpeed * 0.5 * (Math.random() - 0.5);
            
            // Add tilt based on bounce direction - make coins tip more realistically
            const bounceDirection = Math.atan2(item.velocity[2], item.velocity[0]);
            const tiltChange = Math.sin(bounceDirection) * impactSpeed * 0.15;
            item.tilt = (item.tilt || 0) + tiltChange;
            
            // Add random tipping to simulate instability
            item.tilt += (Math.random() - 0.5) * impactSpeed * 0.1;
          }
        }

        // Add collision detection (optimized to skip if too many items)
        if (collectiblesRef.current.length < 100) { // Only do collision detection if reasonable number of items
          for (let j = i + 1; j < collectiblesRef.current.length; j++) {
            const other = collectiblesRef.current[j];
            if (!other.isCollecting && !idsToRemove.has(other.id)) {
              const dx = other.position[0] - item.position[0];
              const dy = other.position[1] - item.position[1];
              const dz = other.position[2] - item.position[2];
              const distSq = dx * dx + dy * dy + dz * dz;
              const collisionDist = PHYSICS.COLLISION_RADIUS * PHYSICS.COLLISION_RADIUS;
              
              if (distSq < collisionDist) {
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
                    impactSpeed: Math.abs(impactSpeed) // Use absolute value for better response
                  });
                }
              }
            }
          }
        }

        // Update physics
        const newVelocity: Vec3 = [...item.velocity];
        
        // Apply gravity and air resistance
        const airResistanceFactor = Math.pow(1 - PHYSICS.AIR_RESISTANCE, deltaTime);
        newVelocity[0] *= airResistanceFactor;
        newVelocity[1] -= PHYSICS.GRAVITY * deltaTime;
        newVelocity[2] *= airResistanceFactor;
        
        // Apply gradual damping based on stopped time (only when on ground)
        if (isOnGround) {
          const dampingFactor = Math.max(0.95, 1 - (item.stoppedTime / 1000)); // Slower, more gradual slowdown
          newVelocity[0] *= dampingFactor;
          newVelocity[2] *= dampingFactor;
        }
        
        // Update position
        const newPosition: Vec3 = [
          item.position[0] + newVelocity[0] * deltaTime,
          item.position[1] + newVelocity[1] * deltaTime,
          item.position[2] + newVelocity[2] * deltaTime
        ];

        // Ground collision check - REMOVED DUPLICATE COLLISION DETECTION
        let finalPosition = newPosition;
        let finalVelocity = newVelocity;
        let finalRotation = item.rotation;
        let finalTilt = item.tilt || 0;
        
        // Only apply ground collision if not already handled above
        if (!isOnGround && newPosition[1] <= PHYSICS.GROUND_OFFSET && newVelocity[1] <= 0) {
          finalPosition[1] = PHYSICS.GROUND_OFFSET;
          finalVelocity[1] = 0;
          
          // Apply strong friction when on ground
          finalVelocity[0] *= PHYSICS.ROLLING_FRICTION;
          finalVelocity[2] *= PHYSICS.ROLLING_FRICTION;
          
          // Add more dramatic tilt when hitting ground (coins fall over)
          finalTilt += (Math.random() - 0.5) * 0.2;
          
          // Add rotation when hitting ground
          finalRotation += finalVelocity[0] * deltaTime * 2;
        }
        
        // Add realistic rotation based on velocity (coins spin when moving)
        const horizontalSpeed = Math.sqrt(finalVelocity[0]**2 + finalVelocity[2]**2);
        if (horizontalSpeed > 0.1) {
          // Reduce spin based on horizontal velocity (rolling effect)
          finalRotation += deltaTime * horizontalSpeed * 2;
          
          // Tilt in the direction of movement (coins fall over when moving)
          const tiltDirection = Math.atan2(finalVelocity[2], finalVelocity[0]);
          finalTilt += Math.sin(tiltDirection) * deltaTime * horizontalSpeed * 0.3;
          
          // Add some wobble for more dynamic movement
          finalTilt += Math.sin(clockRef.current * 10) * deltaTime * horizontalSpeed * 0.1;
        } else {
          // Slow down rotation when nearly stopped
          const rotationDamping = Math.pow(PHYSICS.ANGULAR_DAMPING, deltaTime);
          finalRotation *= rotationDamping;
          
          // Add natural tipping when stopped - coins fall flat
          if (isOnGround && horizontalSpeed < 0.05) {
            // Gradually tip the coin to lay flat
            const targetTilt = 0; // Flat position
            const currentTilt = finalTilt || 0;
            const tiltDiff = targetTilt - currentTilt;
            finalTilt = currentTilt + tiltDiff * deltaTime * 2; // Smooth tipping
          }
        }
        
        // Stop coins completely when moving very slowly to prevent endless sliding
        const speed = Math.sqrt(finalVelocity[0]**2 + finalVelocity[2]**2);
        if (speed < PHYSICS.STOP_THRESHOLD && isOnGround) {  // Only stop when on ground
          finalVelocity[0] = 0;
          finalVelocity[2] = 0;
          // Also stop rotation when stopped
          finalRotation = 0;
        }
        
        return {
          ...item,
          position: finalPosition,
          velocity: finalVelocity,
          rotation: finalRotation,
          tilt: finalTilt
        };
      });

    // Process collisions with enhanced physics
    collisions.forEach(collision => {
      const itemA = updatedCollectibles[collision.a];
      const itemB = updatedCollectibles[collision.b];
      if (itemA && itemB && !itemA.isCollecting && !itemB.isCollecting && 
          !idsToRemove.has(itemA.id) && !idsToRemove.has(itemB.id)) {
        
        // Very gentle collision response
        const restitution = 0.1; // Very low bounciness
        const friction = 0.8; // High friction to slow coins quickly
        
        // Calculate impulse with restitution
        const j = -(1 + restitution) * collision.impactSpeed / 2;
        
        // Apply impulse to velocities (very reduced strength)
        itemA.velocity[0] -= j * collision.normal[0] * 0.1;
        itemA.velocity[1] -= j * collision.normal[1] * 0.1;
        itemA.velocity[2] -= j * collision.normal[2] * 0.1;
        itemB.velocity[0] += j * collision.normal[0] * 0.1;
        itemB.velocity[1] += j * collision.normal[1] * 0.1;
        itemB.velocity[2] += j * collision.normal[2] * 0.1;
        
        // Add very minimal extra bounce force
        const bounceForce = collision.impactSpeed * 0.02;
        itemA.velocity[0] += collision.normal[0] * bounceForce;
        itemA.velocity[1] += collision.normal[1] * bounceForce;
        itemA.velocity[2] += collision.normal[2] * bounceForce;
        itemB.velocity[0] -= collision.normal[0] * bounceForce;
        itemB.velocity[1] -= collision.normal[1] * bounceForce;
        itemB.velocity[2] -= collision.normal[2] * bounceForce;
        
        // Apply friction to tangential velocity
        const relativeVelX = itemB.velocity[0] - itemA.velocity[0];
        const relativeVelY = itemB.velocity[1] - itemA.velocity[1];
        const relativeVelZ = itemB.velocity[2] - itemA.velocity[2];
        
        // Calculate tangential component
        const dotProduct = relativeVelX * collision.normal[0] + 
                          relativeVelY * collision.normal[1] + 
                          relativeVelZ * collision.normal[2];
        
        const tangentialVelX = relativeVelX - dotProduct * collision.normal[0];
        const tangentialVelY = relativeVelY - dotProduct * collision.normal[1];
        const tangentialVelZ = relativeVelZ - dotProduct * collision.normal[2];
        
        // Apply friction to tangential velocity
        const frictionImpulse = Math.min(friction * j, Math.sqrt(tangentialVelX**2 + tangentialVelY**2 + tangentialVelZ**2));
        const tangentialMagnitude = Math.sqrt(tangentialVelX**2 + tangentialVelY**2 + tangentialVelZ**2);
        
        if (tangentialMagnitude > 0.001) {
          const frictionX = (tangentialVelX / tangentialMagnitude) * frictionImpulse;
          const frictionY = (tangentialVelY / tangentialMagnitude) * frictionImpulse;
          const frictionZ = (tangentialVelZ / tangentialMagnitude) * frictionImpulse;
          
          itemA.velocity[0] += frictionX;
          itemA.velocity[1] += frictionY;
          itemA.velocity[2] += frictionZ;
          itemB.velocity[0] -= frictionX;
          itemB.velocity[1] -= frictionY;
          itemB.velocity[2] -= frictionZ;
        }
        
        // Separate the objects to prevent sticking
        const separation = collision.depth / 2;
        itemA.position[0] -= separation * collision.normal[0];
        itemA.position[1] -= separation * collision.normal[1];
        itemA.position[2] -= separation * collision.normal[2];
        itemB.position[0] += separation * collision.normal[0];
        itemB.position[1] += separation * collision.normal[1];
        itemB.position[2] += separation * collision.normal[2];
        
        // Add very gentle rotation based on collision
        const collisionTorque = 0.1; // Very gentle rotation
        itemA.rotation += collision.impactSpeed * collisionTorque * deltaTime;
        itemB.rotation -= collision.impactSpeed * collisionTorque * deltaTime;
        
        // Add very gentle tilt based on collision direction
        const collisionTilt = collision.impactSpeed * 0.05; // Very gentle tilt
        itemA.tilt = (itemA.tilt || 0) + collisionTilt * collision.normal[0];
        itemB.tilt = (itemB.tilt || 0) - collisionTilt * collision.normal[0];
        
        // Add very minimal vertical bounce
        itemA.velocity[1] += collision.impactSpeed * 0.01;
        itemB.velocity[1] += collision.impactSpeed * 0.01;
      }
    });

    // Final cleanup and state update
    const finalCollectibles = updatedCollectibles.filter(item => !idsToRemove.has(item.id));
    collectiblesRef.current = finalCollectibles;
    setCollectibles(finalCollectibles);
    
    // Update performance stats
    if (performanceStats.collectiblesCount !== finalCollectibles.length) {
      setPerformanceStats(prev => ({
        ...prev,
        collectiblesCount: finalCollectibles.length,
        memoryUsage: finalCollectibles.length * 100
      }));
    }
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
        if (groupRef.current) {
          groupRef.current.rotation.x = 0;
          groupRef.current.rotation.z = 0;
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
        if (groupRef.current) {
          groupRef.current.rotation.x = shake;
          groupRef.current.rotation.z = shake;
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
  const GROUND_RADIUS = 12;
  // Each fence piece is about 2 units wide when scaled at 0.8
  // Circumference = 2 * PI * radius
  // Number of segments = circumference / (fence piece width)
  const FENCE_SCALE = 0.8;
  const FENCE_PIECE_WIDTH = 2 * FENCE_SCALE;  // 2 units * scale
  const FENCE_RADIUS = GROUND_RADIUS * 0.62;  // Make fence radius 85% of ground radius
  const FENCE_CIRCUMFERENCE = 2 * Math.PI * FENCE_RADIUS;
  const FENCE_SEGMENTS = Math.floor(FENCE_CIRCUMFERENCE / FENCE_PIECE_WIDTH);  // This will give us evenly spaced pieces
  const FENCE_Y_OFFSET = 1;  // Add this constant for fence height adjustment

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

  // Performance monitoring
  const [performanceStats, setPerformanceStats] = useState({
    fps: 0,
    collectiblesCount: 0,
    memoryUsage: 0,
    lastUpdate: 0
  });
  const frameCountRef = useRef(0);
  const lastFpsUpdateRef = useRef(0);



  // Disable frustum culling for tree model to prevent coin clipping (no artificial bounding boxes)
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.frustumCulled = false;
      groupRef.current.traverse((child) => {
        child.frustumCulled = false;
      });
    }
  }, [groupRef.current]);

  // Handle external transition mode (fullscreen subtle rotation)
  useEffect(() => {
    if (transitionMode === 'rotate') {
      // Frame tightly and start a smooth spin
      frameTreeThirdPerson(1.05, 25, true);
      setSpinState({ startTime: clockRef.current, totalRotation: Math.PI * 2, duration: 1.2 });
    }
  }, [transitionMode]);

  return (
    <>
      {/* Add sky color and clouds */}
      <color attach="background" args={["#4169E1"]} /> {/* Royal Blue */}
      
      {/* Debug sphere to visualize camera view */}
      <mesh position={[0, 0, 0]} visible={false}>
        <sphereGeometry args={[20, 16, 16]} />
        <meshBasicMaterial color="red" wireframe transparent opacity={0.1} />
      </mesh>

      {/* Camera */}
      <PerspectiveCamera
        ref={cameraRef}
        makeDefault
        position={[0, cameraConfig.height, cameraConfig.distance]}
        fov={cameraConfig.fov}
        near={0.0001}  // Even smaller near plane to prevent any clipping
        far={10000}    // Much larger far plane for better depth range
      />

      <ambientLight intensity={0.6} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />

      {/* Ground plane - render first */}
      <mesh
        receiveShadow 
        geometry={groundGeometry} 
        material={groundMaterial} 
        rotation={[-Math.PI / 2, 0, 0]} 
        position={[0, 0, 0]}
        renderOrder={-10}  // Render ground first
      />

      {/* Ground decorations - render second */}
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
            renderOrder={-5}  // Render decorations second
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
            renderOrder={-5}  // Render decorations second
          />
        )
      ))}

      {/* Fence - render third */}
      <group renderOrder={-3}>
        {renderFence()}
      </group>

      {/* Tree group - render fourth */}
      <group 
        ref={groupRef} 
        scale={getModelScale().overall} 
        rotation={[0, (Math.PI / 18) * level, 0]}
        frustumCulled={false}
        renderOrder={-1}  // Render tree fourth
        userData={{ isTree: true, depthTest: false }}  // Disable depth testing for tree
        castShadow
        receiveShadow
      >
        {/* Invisible collision spheres for tree interaction (simplified collision) */}
        <mesh visible={false} position={[0, currentTreeHeight * 0.5, 0]}>
          <sphereGeometry args={[currentTreeHeight * 0.3, 8, 6]} />
          <meshBasicMaterial color="transparent" />
        </mesh>
        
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
                  <primitive object={createLeafGeometry()} />
                )}
                <meshStandardMaterial
                  color={leaf.color}
                  roughness={1.0}
                  metalness={0}
                  flatShading={true}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>

              {/* Collectibles rendered on separate layer - independent of tree */}
        {collectibles && collectibles.length > 0 && (
          <group renderOrder={1000} position={[0, 0, 0.01]}>
          {collectibles
            .filter(item => item && typeof item === 'object' && item.type && item.id)
            .map((item) => (
              item.type === 'coin' ? (
                // Coin 3D cylinder (proper 3D geometry) - Separate layer rendering with shadows
                <mesh
                  key={`collectible-${item.id}`}
                  name={`coin-${item.id}`}
                  position={item.position || [0, 0, 0]}
                  rotation={[Math.PI / 2 + (item.tilt || 0), item.rotation || 1, 1]}  // Rotate 90 degrees around X-axis to stand on edge
                  scale={item.scale || 1}
                  castShadow
                  receiveShadow
                  renderOrder={1000}  // Highest render order to ensure visibility
                  frustumCulled={false}  // Disable frustum culling to ensure visibility
                  userData={{ 
                    itemId: item.id, 
                    type: item.type,
                    isCollectible: true
                  }}
                  onClick={handleClick}
                  onPointerOver={(event) => {
                    if (!isDragging && !item.isCollecting) {
                      collectItem(item.id, event.camera);
                    }
                  }}
                >
                  <cylinderGeometry args={[PHYSICS.COIN_RADIUS, PHYSICS.COIN_RADIUS, PHYSICS.COIN_HEIGHT, 12]} />
                  <meshStandardMaterial
                    color="#FFD700"
                    emissive="#FFD700"
                    emissiveIntensity={0.5}  // Reduced emissive intensity for less glow
                    metalness={0.9}
                    roughness={0.1}
                    side={THREE.DoubleSide}
                    transparent={true}
                    opacity={item.opacity !== undefined ? item.opacity : 1}
                    depthTest={false}  // Disable depth testing - render on top of everything
                    depthWrite={false}  // Don't write to depth buffer
                  />
                </mesh>
              ) : (
                // Leaf 3D geometry
                <mesh
                  key={`collectible-${item.id}`}
                  position={item.position || [0, 0, 0]}
                  rotation={[item.tilt || 0, item.rotation || 0, 0]}
                  scale={item.scale || 1}
                  renderOrder={100}
                  frustumCulled={false}
                  userData={{ 
                    itemId: item.id, 
                    type: item.type,
                    isCollectible: true,
                    depthTest: false  // Disable depth testing to ensure visibility
                  }}
                  onClick={handleClick}
                  onPointerOver={(event) => {
                    if (!isDragging && !item.isCollecting) {
                      collectItem(item.id, event.camera);
                    }
                  }}
                >
                  <sphereGeometry args={[PHYSICS.COIN_RADIUS, 8, 6]} />
                  <meshStandardMaterial
                    color={item.color || "#4CAF50"}
                    side={THREE.DoubleSide}
                    transparent
                    opacity={item.opacity !== undefined ? item.opacity : 1}
                  />
                </mesh>
              )
            ))}
        </group>
      )}

      {/* Invisible hitbox for tree interaction */}
      <mesh
        userData={{ isTreePart: true }}
        position={[0, getHitboxDimensions().height / 2, 0]}
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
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


    </>
  );
} 