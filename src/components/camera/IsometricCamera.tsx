import { OrthographicCamera } from '@react-three/drei';

interface CameraProps {
  zoom: number;
}

export const IsometricCamera = ({ zoom }: CameraProps) => {
  return (
    <OrthographicCamera
      makeDefault
      position={[10, 10, 10]}
      zoom={zoom}
      near={0.1}
      far={1000}
      onUpdate={(c) => c.lookAt(0, 0, 0)}
    />
  );
};
