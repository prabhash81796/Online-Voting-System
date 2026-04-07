import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, Shadow, Spacing } from '../constants/theme';

export default function Register() {
  const router = useRouter();

  const [aadhaar, setAadhaar] = useState('');
  const [mobile, setMobile] = useState('');

  const handleProceed = () => {
    if (!/^\d{12}$/.test(aadhaar)) {
      Alert.alert("Invalid Aadhaar", "Aadhaar must be exactly 12 digits");
      return;
    }

    if (!/^\d{10}$/.test(mobile)) {
      Alert.alert("Invalid Mobile", "Mobile number must be exactly 10 digits");
      return;
    }

    // ✅ Pass Aadhaar & Mobile to face registration screen
    router.push({
      pathname: '/face_registration',
      params: { aadhaar, mobile }
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name="person-add" size={50} color={Colors.light.secondary} />
          </View>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Register your identity on the blockchain</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Registration Details</Text>
          <Text style={styles.cardSubtitle}>Ensure your biometric data matches your official records</Text>

          <View style={styles.inputGroup}>
            <View style={styles.inputLabelContainer}>
              <Ionicons name="id-card-outline" size={18} color={Colors.light.textMuted} />
              <Text style={styles.inputLabel}>Aadhaar Number</Text>
            </View>
            <TextInput
              placeholder="1234 5678 9012"
              style={styles.input}
              keyboardType="numeric"
              value={aadhaar}
              onChangeText={setAadhaar}
              maxLength={12}
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.inputLabelContainer}>
              <Ionicons name="call-outline" size={18} color={Colors.light.textMuted} />
              <Text style={styles.inputLabel}>Mobile Number</Text>
            </View>
            <TextInput
              placeholder="98765 43210"
              style={styles.input}
              keyboardType="numeric"
              value={mobile}
              onChangeText={setMobile}
              maxLength={10}
              placeholderTextColor="#94a3b8"
            />
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={handleProceed}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>Start Biometric Enrollment</Text>
            <Ionicons name="camera-outline" size={20} color="#fff" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </View>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={20} color={Colors.light.primary} />
          <Text style={styles.infoText}>
            Your biometric data is encrypted and stored securely using your private key.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background
  },
  scrollContent: {
    padding: Spacing.xl,
    flexGrow: 1,
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    top: Spacing.xl,
    left: Spacing.xl,
    zIndex: 1,
    padding: 8,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  iconContainer: {
    width: 90,
    height: 90,
    borderRadius: BorderRadius.xl,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
    ...Shadow.md,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.light.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.light.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.light.surface,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
    ...Shadow.md,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 6,
  },
  cardSubtitle: {
    fontSize: 13,
    color: Colors.light.textMuted,
    marginBottom: Spacing.xl,
  },
  inputGroup: {
    marginBottom: Spacing.lg,
  },
  inputLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    marginLeft: 6,
  },
  input: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: BorderRadius.md,
    fontSize: 16,
    color: Colors.light.text,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  button: {
    backgroundColor: Colors.light.primary,
    padding: 18,
    borderRadius: BorderRadius.lg,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#eff6ff',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.xxl,
    alignItems: 'center',
  },
  infoText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 12,
    color: '#1e40af',
    lineHeight: 18,
  }
});

