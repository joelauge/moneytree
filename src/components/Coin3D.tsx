import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Cylinder, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';

interface Coin3DProps {
  position: [number, number, number];
  onAnimationComplete: () => void;
}

export default function Coin3D({ position, onAnimationComplete }: Coin3DProps) {
  const coinRef = useRef<THREE.Mesh>(null);
  const velocity = useRef({ x: (Math.random() - 0.5) * 2, y: 4, z: (Math.random() - 0.5) * 2 });
  const initialPosition = useRef([...position]);

  useFrame((_, delta) => {
    if (coinRef.current) {
      // Apply gravity
      velocity.current.y -= 9.8 * delta;

      // Update position
      coinRef.current.position.x += velocity.current.x * delta;
      coinRef.current.position.y += velocity.current.y * delta;
      coinRef.current.position.z += velocity.current.z * delta;

      // Rotate coin
      coinRef.current.rotation.x += 5 * delta;
      coinRef.current.rotation.y += 2 * delta;

      // Remove coin if it falls below initial position
      if (coinRef.current.position.y < initialPosition.current[1] - 5) {
        onAnimationComplete();
      }
    }
  });

  return (
    <group>
      {/* Add point light that follows the coin */}
      <pointLight
        position={[0, 0.2, 0]}
        distance={1}
        intensity={0.5}
        color="#FFD700"
      />
      
      <Cylinder
        ref={coinRef}
        args={[0.15, 0.15, 0.02, 32]}
        position={position}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <meshPhysicalMaterial 
          color="#FFD700"
          metalness={1}
          roughness={0.1}
          clearcoat={1}
          clearcoatRoughness={0.1}
          reflectivity={1}
        />
      </Cylinder>
    </group>
  );
} 