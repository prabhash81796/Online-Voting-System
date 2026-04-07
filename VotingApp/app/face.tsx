
import { View, Text, Button, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';

export default function FaceScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraRef, setCameraRef] = useState<any>(null);
  const [capturing, setCapturing] = useState(false);

  const router = useRouter();
  const { aadhaar } = useLocalSearchParams();

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text>Camera permission required</Text>
        <Button title="Allow Camera" onPress={requestPermission} />
      </View>
    );
  }

  const captureForLiveness = async () => {
    if (!cameraRef) return;

    setCapturing(true);
    const frames: string[] = [];

    // Capture multiple frames (simulate video)
    for (let i = 0; i < 5; i++) {
      const photo = await cameraRef.takePictureAsync({ skipProcessing: true });
      frames.push(photo.uri);
      await new Promise((r) => setTimeout(r, 400));
    }

    setCapturing(false);

    console.log('Captured frames:', frames.length);

    // Pass frames to thumb screen / backend later
    router.push({
      pathname: '/thumb',
      params: { aadhaar, faceFrames: JSON.stringify(frames) },
    });
  };

  return (
    <View style={{ flex: 1 }}>
      <CameraView
        style={{ flex: 1 }}
        ref={(ref) => setCameraRef(ref)}
        facing="front"
      />

      <View style={styles.controls}>
        <Text style={styles.text}>
          Please blink your eyes to verify liveness
        </Text>
        <Button
          title={capturing ? 'Capturing...' : 'Start Liveness Check'}
          onPress={captureForLiveness}
          disabled={capturing}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    padding: 16,
    backgroundColor: '#000',
  },
  text: {
    color: '#fff',
    textAlign: 'center',
    marginBottom: 10,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
