import React from 'react';

interface LightsProps {
  children: React.ReactNode;
}

export const Lights = ({ children }: LightsProps) => {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[10, 20, 10]}
        intensity={1}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      {children}
    </>
  );
};
