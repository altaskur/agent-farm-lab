import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import type { PlotStatus } from '../../store/useGameStore';
import { GROWTH_STAGE_MS } from '../../store/useEconomyStore';

interface PlotProps {
  id: string;
  position: [number, number, number];
  status: PlotStatus;
  plantedAt: number | null;
}

const PumpkinModel = () => {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}models/pumpkin/pumpkin.glb`);
  const clone = useMemo(() => scene.clone(true), [scene]);
  return <primitive object={clone} scale={2.5} position={[0, 0.05, 0]} />;
};

const HighlightRing = ({ status }: { status: PlotStatus }) => {
  const ringRef = useRef<THREE.Mesh>(null);

  const color = status === 'empty'
    ? '#facc15'
    : status === 'mature'
    ? '#f97316'
    : '#60a5fa';

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const t = clock.getElapsedTime();
    const pulse = 1 + Math.sin(t * 4) * 0.06;
    ringRef.current.scale.setScalar(pulse);
    const mat = ringRef.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = 0.6 + Math.sin(t * 4) * 0.4;
  });

  return (
    <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]}>
      <ringGeometry args={[1.05, 1.2, 48]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.8}
        transparent
        opacity={0.85}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
};

export const Plot = ({ id, position, status, plantedAt }: PlotProps) => {
  const growPlot = useGameStore((state) => state.growPlot);
  const highlightedId = useGameStore((state) => state.highlightedId);
  const isHighlighted = highlightedId === id;

  useEffect(() => {
    if (status === 'mature' || status === 'empty' || !plantedAt) return;

    const now     = Date.now();
    const elapsed = now - plantedAt;

    if (status === 'seeded') {
      const remaining = GROWTH_STAGE_MS - elapsed;
      if (remaining <= 0) {
        growPlot(id, 'sprouting');
        return;
      }
      const timer = setTimeout(() => growPlot(id, 'sprouting'), remaining);
      return () => clearTimeout(timer);
    }

    if (status === 'sprouting') {
      const remaining = GROWTH_STAGE_MS * 2 - elapsed;
      if (remaining <= 0) {
        growPlot(id, 'mature');
        return;
      }
      const timer = setTimeout(() => growPlot(id, 'mature'), remaining);
      return () => clearTimeout(timer);
    }
  }, [id, status, plantedAt, growPlot]);

  return (
    <group position={position} name={id} userData={{ type: 'plot', id }}>
      <mesh receiveShadow position={[0, -0.01, 0]}>
        <boxGeometry args={[2.2, 0.08, 2.2]} />
        <meshStandardMaterial
          color="#451a03"
          roughness={0.9}
          emissive={isHighlighted ? '#4a1200' : '#000000'}
          emissiveIntensity={isHighlighted ? 0.4 : 0}
        />
      </mesh>
      <mesh receiveShadow position={[0, -0.02, 0]}>
        <boxGeometry args={[2.3, 0.06, 2.3]} />
        <meshStandardMaterial color="#271105" roughness={0.9} />
      </mesh>

      {isHighlighted && <HighlightRing status={status} />}

      {status === 'seeded' && (
        <mesh castShadow position={[0, 0.08, 0]}>
          <dodecahedronGeometry args={[0.25, 0]} />
          <meshStandardMaterial color="#2d1508" roughness={0.8} />
        </mesh>
      )}

      {status === 'sprouting' && (
        <group>
          <mesh castShadow position={[0, 0.08, 0]}>
            <dodecahedronGeometry args={[0.25, 0]} />
            <meshStandardMaterial color="#2d1508" roughness={0.8} />
          </mesh>
          <group position={[0, 0.15, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.25, 8]} />
              <meshStandardMaterial color="#22c55e" roughness={0.4} />
            </mesh>
            <mesh castShadow position={[0.08, 0.1, 0]} rotation={[0, 0, 0.6]}>
              <boxGeometry args={[0.18, 0.02, 0.12]} />
              <meshStandardMaterial color="#4ade80" roughness={0.5} />
            </mesh>
            <mesh castShadow position={[-0.08, 0.1, 0]} rotation={[0, 0, -0.6]}>
              <boxGeometry args={[0.18, 0.02, 0.12]} />
              <meshStandardMaterial color="#4ade80" roughness={0.5} />
            </mesh>
          </group>
        </group>
      )}

      {status === 'mature' && <PumpkinModel />}
    </group>
  );
};

useGLTF.preload(`${import.meta.env.BASE_URL}models/pumpkin/pumpkin.glb`);
