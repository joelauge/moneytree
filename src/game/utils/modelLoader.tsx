import React, { ReactNode, Suspense } from 'react';
import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

interface ModelLoaderProps {
  children: ReactNode;
}

export function useGLTFModel(path: string) {
  return useLoader(GLTFLoader, path);
}

export function ModelLoader({ children }: ModelLoaderProps) {
  return (
    <Suspense fallback={null}>
      {children}
    </Suspense>
  );
} 