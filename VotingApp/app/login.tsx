import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, Shadow, Spacing } from '../constants/theme';

export default function Login() {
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

    // ✅ Pass Aadhaar & Mobile to face verification screen
    router.push({
      pathname: '/face_verification',
      params: { aadhaar, mobile }
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Ionicons name="shield-checkmark" size={60} color={Colors.light.primary} />
          </View>
          <Text style={styles.title}>SecureVote</Text>
          <Text style={styles.subtitle}>Blockchain-Based Online Voting</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Voter Login</Text>
          <Text style={styles.cardSubtitle}>Enter your details to verify your identity</Text>

          <View style={styles.inputGroup}>
            <View style={styles.inputLabelContainer}>
              <Ionicons name="person-outline" size={18} color={Colors.light.textMuted} />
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
            <Text style={styles.buttonText}>Login</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 8 }} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.registerLink}
            onPress={() => router.push('/register')}
          >
            <Text style={styles.registerText}>Don't have an account? <Text style={styles.registerAction}>Register Now</Text></Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Secured by Polygon Blockchain</Text>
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
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  logoContainer: {
    width: 100,
    height: 100,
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
    fontSize: 16,
    color: Colors.light.textMuted,
    marginTop: 4,
  },
  card: {
    backgroundColor: Colors.light.surface,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
    ...Shadow.md,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: 8,
  },
  cardSubtitle: {
    fontSize: 14,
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
    backgroundColor: '#f1f5f9',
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
  registerLink: {
    marginTop: Spacing.xl,
    alignItems: 'center',
  },
  registerText: {
    color: Colors.light.textMuted,
    fontSize: 14,
  },
  registerAction: {
    color: Colors.light.primary,
    fontWeight: 'bold',
  },
  footer: {
    marginTop: Spacing.xxl,
    alignItems: 'center',
  },
  footerText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  }
});

