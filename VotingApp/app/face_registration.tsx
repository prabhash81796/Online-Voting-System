import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, Shadow, Spacing } from '../constants/theme';

const STEPS = ['Look STRAIGHT', 'Turn Face LEFT', 'Turn Face RIGHT'];
const BACKEND_URL = "http://10.97.147.195:3000";
const ML_URL = "http://10.97.147.195:5000";

export default function FaceRegistration() {
  const [permission, requestPermission] = useCameraPermissions();
  const [step, setStep] = useState(0);
  const [faces, setFaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const cameraRef = useRef<any>(null);
  const router = useRouter();

  // Aadhaar & Mobile from Register UI
  const { aadhaar, mobile } = useLocalSearchParams<{
    aadhaar: string;
    mobile: string;
  }>();

  if (!aadhaar || !mobile) {
    Alert.alert("Error", "Registration details missing. Please start again.");
    router.replace('/register');
    return null;
  }

  if (!permission?.granted) {
    return (
      <View style={styles.center}>
        <Ionicons name="camera-outline" size={80} color={Colors.light.primary} />
        <Text style={styles.permissionText}>Camera access is required for identity enrollment</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 1. Extract vector via Node Proxy
  // ⚠️ NO AbortController — React Native fetch + FormData + AbortController
  // causes premature 'Aborted' errors on Android for large file uploads.
  const extractVector = async (allFaces: any[]) => {
    const formData = new FormData();
    allFaces.forEach((photo, index) => {
      formData.append("images", {
        uri: photo.uri,
        name: `face${index}.jpg`,
        type: "image/jpeg"
      } as any);
    });

    console.log(`🔗 Sending ${allFaces.length} images to ${BACKEND_URL}/extract-face-proxy`);

    try {
      // No AbortController — let fetch run until server responds
      const res = await fetch(`${BACKEND_URL}/extract-face-proxy`, {
        method: "POST",
        body: formData,
      });

      const text = await res.text();
      console.log('📩 Response preview:', text.substring(0, 120));
      try {
        const json = JSON.parse(text);
        if (!json.success && json.message) {
          throw new Error(json.message);
        }
        return json;
      } catch (e: any) {
        console.warn("Invalid JSON:", text);
        throw new Error(e.message || "Invalid server response");
      }
    } catch (err: any) {
      console.log("❌ Extraction Error:", err.message);
      throw err;
    }
  };

  // 2. Save vector to Node Backend (WITH images for face deduplication)
  const saveToBackend = async (encryptedVector: string, allFaces: any[]) => {
    const formData = new FormData();
    formData.append("aadhaar", aadhaar);
    formData.append("mobile", mobile);
    formData.append("encryptedVectorBase64", encryptedVector);

    // Send images for face deduplication check on the backend
    allFaces.forEach((photo, index) => {
      formData.append("images", {
        uri: photo.uri,
        name: `face${index}.jpg`,
        type: "image/jpeg"
      } as any);
    });

    const res = await fetch(`${BACKEND_URL}/save-face-vector`, {
      method: "POST",
      body: formData
    });
    return await res.json();
  };

  const handleCapture = async () => {
    if (!cameraRef.current || loading) return;

    // Lower quality = smaller file = faster upload
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.3 });
    setFaces(prev => [...prev, photo]);

    if (step < 2) {
      setStep(step + 1);
    } else {
      setLoading(true);
      const allFaces = faces.concat(photo);

      try {
        // Step 1: Extract face features (takes 30-60s on CPU)
        setStatusMsg('Processing face...');
        const mlResult = await extractVector(allFaces);
        if (!mlResult.success) {
          Alert.alert("Registration Error", mlResult.message || "Face extraction failed", [
            { text: "OK", onPress: () => router.replace("/(tabs)") }
          ]);
          setLoading(false);
          setStatusMsg('');
          return;
        }

        // Step 2: Save to backend DB
        setStatusMsg('Saving registration...');
        const backendResult = await saveToBackend(mlResult.encrypted_vector, allFaces);
        if (backendResult.success) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.replace("/register-success");
        } else {
          Alert.alert("Registration Message", backendResult.message || "Failed to save registration", [
            { text: "OK", onPress: () => router.replace("/(tabs)") }
          ]);
        }
      } catch (err: any) {
        console.log('❌ Error:', err.message);
        Alert.alert(
          "Network Error",
          `Could not connect to the backend.\n\nMake sure the server is running at ${BACKEND_URL}`,
          [{ text: "OK", onPress: () => router.replace("/(tabs)") }]
        );
      } finally {
        setLoading(false);
        setStatusMsg('');
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={Colors.light.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Biometric Enrollment</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressDots}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i <= step ? styles.activeDot : null,
                i < step ? styles.completedDot : null
              ]}
            />
          ))}
        </View>
        <Text style={styles.stepTitle}>Enrollment Step {step + 1} of 3</Text>
        <Text style={styles.instruction}>{STEPS[step]}</Text>
      </View>

      <View style={styles.cameraWrapper}>
        <View style={styles.cameraFrame}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="front"
          />
          {/* 🔍 Scanning Overlay (Oval) */}
          <View style={styles.overlayContainer}>
            <View style={styles.ovalGuide} />
            <Text style={styles.guideText}>Keep your face steady</Text>
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.button, loading ? styles.buttonDisabled : null]}
          onPress={handleCapture}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <>
              <ActivityIndicator color="#fff" />
              {!!statusMsg && (
                <Text style={[styles.buttonText, { marginLeft: 10, fontSize: 13 }]}>{statusMsg}</Text>
              )}
            </>
          ) : (
            <>
              <Text style={styles.buttonText}>
                {step === 2 ? 'Complete Enrollment' : 'Capture Profile'}
              </Text>
              <Ionicons name="shield-checkmark" size={20} color="#fff" style={{ marginLeft: 8 }} />
            </>
          )}
        </TouchableOpacity>
        <Text style={styles.securityText}>
          <Ionicons name="finger-print" size={12} color={Colors.light.textMuted} /> Encrypted Biometric Identity Storage
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
  },
  backButton: {
    padding: 4,
  },
  progressContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  progressDots: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  dot: {
    width: 30,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: Colors.light.secondary,
  },
  completedDot: {
    backgroundColor: Colors.light.success,
  },
  stepTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  instruction: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.light.text,
    marginTop: 4,
  },
  cameraWrapper: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    justifyContent: 'center',
  },
  cameraFrame: {
    aspectRatio: 3 / 4,
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: '#000',
    position: 'relative',
    ...Shadow.md,
  },
  camera: {
    flex: 1,
  },
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  ovalGuide: {
    width: '75%',
    height: '75%',
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 1000,
    borderStyle: 'dashed',
  },
  guideText: {
    color: '#fff',
    marginTop: 20,
    fontSize: 14,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  footer: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
  button: {
    backgroundColor: Colors.light.primary,
    width: '100%',
    padding: 18,
    borderRadius: BorderRadius.lg,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
  },
  securityText: {
    marginTop: Spacing.md,
    fontSize: 12,
    color: Colors.light.textMuted,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  permissionText: {
    fontSize: 16,
    textAlign: 'center',
    marginVertical: Spacing.lg,
    color: Colors.light.text,
  },
  permissionButton: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
  },
  permissionButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});
