import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { spatialAudio } from '../audio/SpatialAudioEngine';
import { useMuseumStore } from '../store/useMuseumStore';

export function SpatialAudioRig() {
  const { camera, scene } = useThree();
  const audioEnabled = useMuseumStore((s) => s.audioEnabled);

  useEffect(() => {
    if (audioEnabled) {
      spatialAudio.attachToCamera(camera, scene);
      spatialAudio.setEnabled(true);
    } else {
      spatialAudio.setEnabled(false);
    }
  }, [audioEnabled, camera, scene]);

  useEffect(() => {
    return () => {
      spatialAudio.dispose(camera);
    };
  }, [camera]);

  return null;
}
