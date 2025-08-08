import * as THREE from 'three';
import { GLTFExporter } from 'three-stdlib';
import fs from 'fs';
import path from 'path';

// Create the models directory if it doesn't exist
const modelsDir = path.join(process.cwd(), 'public', 'models');
['trees', 'decorations', 'coins'].forEach(dir => {
  const fullPath = path.join(modelsDir, dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
});

// Export function
function exportGLTF(scene: THREE.Scene, fileName: string) {
  const exporter = new GLTFExporter();
  
  const onComplete = (gltf: ArrayBuffer | object) => {
    if (gltf instanceof ArrayBuffer) {
      fs.writeFileSync(fileName, Buffer.from(gltf));
    } else {
      fs.writeFileSync(fileName, JSON.stringify(gltf));
    }
    console.log(`Exported ${fileName}`);
  };

  const onError = (error: any) => {
    console.error(`An error occurred while exporting ${fileName}:`, error);
  };

  exporter.parse(
    scene,
    onComplete,
    onError,
    { binary: true }
  );
}

// Create tree models
function createTreeModels() {
  // Base trunk (sapling)
  const saplingScene = new THREE.Scene();
  const trunkGeometry = new THREE.CylinderGeometry(0.12, 0.15, 2.0, 8);
  const trunkMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x8B4513,
    roughness: 1.0,
    metalness: 0
  });
  const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
  saplingScene.add(trunk);
  exportGLTF(saplingScene, path.join(modelsDir, 'trees', 'sapling_trunk.glb'));

  // Leaf models
  const leafScene = new THREE.Scene();
  // Regular leaf (sphere)
  const sphereLeaf = new THREE.Mesh(
    new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshStandardMaterial({ 
      color: 0x2D5A27,
      roughness: 1.0,
      metalness: 0
    })
  );
  leafScene.add(sphereLeaf);
  exportGLTF(leafScene, path.join(modelsDir, 'trees', 'leaf_sphere.glb'));

  // Pine leaf (cone)
  const pineScene = new THREE.Scene();
  const pineLeaf = new THREE.Mesh(
    new THREE.ConeGeometry(1, 1, 8),
    new THREE.MeshStandardMaterial({ 
      color: 0x2D5A27,
      roughness: 1.0,
      metalness: 0
    })
  );
  pineScene.add(pineLeaf);
  exportGLTF(pineScene, path.join(modelsDir, 'trees', 'leaf_pine.glb'));
}

// Create decoration models
function createDecorationModels() {
  // Rock
  const rockScene = new THREE.Scene();
  const rockGeometry = new THREE.DodecahedronGeometry(1, 0);
  const rockMaterial = new THREE.MeshStandardMaterial({
    color: 0x808080,
    roughness: 1.0,
    metalness: 0
  });
  const rock = new THREE.Mesh(rockGeometry, rockMaterial);
  rockScene.add(rock);
  exportGLTF(rockScene, path.join(modelsDir, 'decorations', 'rock.glb'));

  // Grass tuft
  const grassScene = new THREE.Scene();
  const grassGeometry = new THREE.ConeGeometry(0.5, 1, 4);
  const grassMaterial = new THREE.MeshStandardMaterial({
    color: 0x3A5F0B,
    roughness: 1.0,
    metalness: 0
  });
  const grass = new THREE.Mesh(grassGeometry, grassMaterial);
  grassScene.add(grass);
  exportGLTF(grassScene, path.join(modelsDir, 'decorations', 'grass.glb'));
}

// Create coin model
function createCoinModel() {
  const coinScene = new THREE.Scene();
  const coinGeometry = new THREE.CylinderGeometry(1, 1, 0.1, 16);
  const coinMaterial = new THREE.MeshStandardMaterial({
    color: 0xFFD700,
    roughness: 1.0,
    metalness: 0
  });
  const coin = new THREE.Mesh(coinGeometry, coinMaterial);
  coin.rotation.x = Math.PI / 2;
  coinScene.add(coin);
  exportGLTF(coinScene, path.join(modelsDir, 'coins', 'coin.glb'));
}

// Export all models
createTreeModels();
createDecorationModels();
createCoinModel();

console.log('Models exported successfully!'); 