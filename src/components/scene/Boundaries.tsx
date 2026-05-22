import { CuboidCollider, RigidBody } from '@react-three/rapier';

export const Boundaries = () => {
  return (
    <RigidBody type="fixed">
      <CuboidCollider position={[0, 2, -10]} args={[10, 2, 0.2]} />
      <CuboidCollider position={[0, 2, 10]} args={[10, 2, 0.2]} />
      <CuboidCollider position={[10, 2, 0]} args={[0.2, 2, 10]} />
      <CuboidCollider position={[-10, 2, 0]} args={[0.2, 2, 10]} />
    </RigidBody>
  );
};
