import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { RigidBody, CuboidCollider } from '@react-three/rapier';

interface GroundProps {
  size: number;
}

const TILE_SCALE = 1.5;
const TILE_HEIGHT = 0.2 * TILE_SCALE;
const R = 0.5774 * TILE_SCALE;
const COL_STEP = Math.sqrt(3) * R;
const ROW_STEP = 1.5 * R;

function buildHexGrid(halfSize: number) {
  const positions: [number, number][] = [];
  const rows = Math.ceil((halfSize * 2) / ROW_STEP) + 2;
  const cols = Math.ceil((halfSize * 2) / COL_STEP) + 2;
  const startZ = -Math.floor(rows / 2) * ROW_STEP;
  const startX = -Math.floor(cols / 2) * COL_STEP;

  for (let row = 0; row < rows; row++) {
    const z = startZ + row * ROW_STEP;
    const xOffset = row % 2 === 1 ? COL_STEP / 2 : 0;
    for (let col = 0; col < cols; col++) {
      const x = startX + col * COL_STEP + xOffset;
      positions.push([x, z]);
    }
  }
  return positions;
}

const GrassTerrain = ({ size }: { size: number }) => {
  const { scene: grassScene } = useGLTF(`${import.meta.env.BASE_URL}models/terrain/grass.glb`);
  const positions = useMemo(() => buildHexGrid(size / 2), [size]);

  return (
    <>
      {positions.map(([x, z], i) => {
        const clone = grassScene.clone(true);
        return (
          <primitive
            key={i}
            object={clone}
            position={[x, -TILE_HEIGHT, z]}
            scale={TILE_SCALE}
          />
        );
      })}
    </>
  );
};

export const Ground = ({ size }: GroundProps) => {
  return (
    <group>
      <RigidBody type="fixed">
        <CuboidCollider args={[size / 2, 0.05, size / 2]} position={[0, -0.05, 0]} />
      </RigidBody>

      <GrassTerrain size={size} />
    </group>
  );
};

useGLTF.preload(`${import.meta.env.BASE_URL}models/terrain/grass.glb`);
