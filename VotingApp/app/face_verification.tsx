import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, Shadow, Spacing } from '../constants/theme';
import { UserStorage } from '../utils/userStorage';

const STEPS = ['Turn Face LEFT', 'Turn Face RIGHT', 'Look STRAIGHT'];
const BACKEND_URL = "http://10.97.147.195:3000";

export default function FaceVerification() {
  const [permission, requestPermission] = useCameraPermissions();
  const [step, setStep] = useState(0);
  const [faces, setFaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const cameraRef = useRef<any>(null);
  const router = useRouter();

  // ✅ Aadhaar & Mobile from Login UI
  const { aadhaar, mobile } = useLocalSearchParams<{
    aadhaar: string;
    mobile: string;
  }>();

  // 📡 Connectivity test on mount
  useEffect(() => {
    const testConn = async () => {
      try {
        const ping = await fetch(`${BACKEND_URL}/parties`, { method: 'GET' });
        console.log("📡 Backend Reachable:", ping.status);
      } catch (e) {
        console.log("📡 Backend Unreachable:", BACKEND_URL);
      }
    };
    testConn();
  }, []);

  if (!aadhaar || !mobile) {
    Alert.alert("Error", "Login details missing. Please login again.");
    router.replace("/(tabs)");
    return null;
  }

  if (!permission?.granted) {
    return (
      <View style={styles.center}>
        <Ionicons name="camera-outline" size={80} color={Colors.light.primary} />
        <Text style={styles.permissionText}>Camera access is required for identity verification</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 🔐 Send live faces to backend (LOGIN VERIFICATION)
  const verifyWithBackend = async (allFaces: any[]) => {
    const formData = new FormData();

    formData.append("aadhaar", aadhaar);
    formData.append("mobile", mobile);

    allFaces.forEach((photo, index) => {
      formData.append("images", {
        uri: photo.uri,
        name: `face${index}.jpg`,
        type: "image/jpeg"
      } as any);
    });

    console.log(`🔗 Sending verification request to ${BACKEND_URL}/verify-login-face`);
    console.log(`📸 Sending ${allFaces.length} images (quality 0.3)`);

    try {
      // NOTE: No AbortController — React Native fetch + FormData + AbortController
      // causes premature 'Aborted' errors on Android for large file uploads.
      const res = await fetch(`${BACKEND_URL}/verify-login-face`, {
        method: "POST",
        body: formData,
        headers: {
          'Accept': 'application/json',
        }
      });

      console.log(`✅ Response status: ${res.status}`);
      const text = await res.text();
      console.log("Backend response preview:", text.substring(0, 100));

      try {
        return JSON.parse(text);
      } catch {
        throw new Error("Backend returned non-JSON response");
      }
    } catch (fetchErr: any) {
      if (fetchErr.name === 'AbortError') {
        throw new Error("Request timed out. Please check your internet and try again.");
      }
      console.log("❌ Fetch error:", fetchErr.message);
      throw fetchErr;
    }
  };

  const handleCapture = async () => {
    if (!cameraRef.current || loading) return;

    // Use 0.3 quality for faster upload
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.3 });
    console.log(`📸 Captured image ${step + 1}/3`);
    setFaces(prev => [...prev, photo]);

    if (step < 2) {
      setStep(step + 1);
    } else {
      setLoading(true);
      setStatusMsg('Verifying identity...');
      const allFaces = faces.concat(photo);

      try {
        const result = await verifyWithBackend(allFaces);

        if (!result.success) {
          Alert.alert("Verification Failed", result.message || "Verification failed", [
            { text: "OK", onPress: () => router.replace("/(tabs)") }
          ]);
          setLoading(false);
          return;
        }

        if (result.match) {
          if (result.alreadyVoted) {
            Alert.alert("Voting Status", "the user alredy voted in block chain", [
              { text: "OK", onPress: () => router.replace("/(tabs)") }
            ]);
            return;
          }

          // Save credentials for voting
          await UserStorage.saveCredentials(aadhaar, mobile);

          // 🚀 AUTOMATIC REDIRECT
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.replace("/vote");
        } else {
          Alert.alert("Verification Failed", "Face does not match. Please try again or re-register.", [
            { text: "OK", onPress: () => router.replace("/(tabs)") }
          ]);
        }
      } catch (err: any) {
        console.log("❌ Verification error:", err.message);
        Alert.alert("Error", err.message || "Network Error. Please ensure the backend is running at " + BACKEND_URL, [
          { text: "OK", onPress: () => router.replace("/(tabs)") }
        ]);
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
        <Text style={styles.headerTitle}>Biometric Scan</Text>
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
        <Text style={styles.stepTitle}>Step {step + 1} of 3</Text>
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
            <Text style={styles.guideText}>Place face within the oval</Text>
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
              {!!statusMsg && <Text style={[styles.buttonText, { marginLeft: 10, fontSize: 13 }]}>{statusMsg}</Text>}
            </>
          ) : (
            <>
              <Text style={styles.buttonText}>
                {step === 2 ? 'Verify Identity' : 'Capture Image'}
              </Text>
              <Ionicons name="camera" size={20} color="#fff" style={{ marginLeft: 8 }} />
            </>
          )}
        </TouchableOpacity>
        <Text style={styles.securityText}>
          <Ionicons name="lock-closed" size={12} color={Colors.light.textMuted} /> Encrypted Zero-Knowledge Verification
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
    backgroundColor: Colors.light.primary,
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
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  ovalGuide: {
    width: '75%',
    height: '75%',
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 1000, // Makes it an oval due to aspectRatio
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

