import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import { RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';

const NPC_ID = 'npc-shopkeeper';

const HighlightRing = () => {
  const ringRef = useRef<THREE.Mesh>(null);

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
      <ringGeometry args={[0.55, 0.7, 48]} />
      <meshStandardMaterial
        color="#a855f7"
        emissive="#a855f7"
        emissiveIntensity={0.8}
        transparent
        opacity={0.85}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
};

export const Merchant = () => {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(`${import.meta.env.BASE_URL}models/merchant/character-b.glb`);
  const { actions } = useAnimations(animations, groupRef);
  const highlightedId = useGameStore((state) => state.highlightedId);
  const isHighlighted = highlightedId === NPC_ID;

  useEffect(() => {
    actions['idle']?.reset().fadeIn(0.3).play();
  }, [actions]);

  return (
    <RigidBody type="fixed" position={[-8, 0, -8]}>
      <group
        ref={groupRef}
        name={NPC_ID}
        userData={{ type: 'npc', id: NPC_ID }}
      >
        <group rotation={[0, Math.PI / 4, 0]}>
          <primitive object={scene} scale={0.9} />
        </group>
        {isHighlighted && <HighlightRing />}
      </group>
    </RigidBody>
  );
};

useGLTF.preload(`${import.meta.env.BASE_URL}models/merchant/character-b.glb`);
