import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';

export default function ThumbScreen() {
  const { aadhaar } = useLocalSearchParams();
  const [thumbScanned, setThumbScanned] = useState(false);

  const proceedVerification = () => {
    if (!thumbScanned) {
      Alert.alert(
        'Thumb not scanned',
        'Please scan your thumb using the biometric scanner before proceeding.'
      );
      return;
    }

    // Later → ML verification
    Alert.alert('Verification', 'Proceeding to biometric verification');
  };

  return (
    <View style={styles.container}>
      <Ionicons name="finger-print-outline" size={120} color="#2563eb" />

      <Text style={styles.title}>
        Place your finger on the scanner
      </Text>

      <Text style={styles.subtitle}>
        Fingerprint will be captured using the biometric scanner
      </Text>

      {/* Simulated scan confirmation */}
      <TouchableOpacity
        style={[
          styles.scanButton,
          thumbScanned && { backgroundColor: '#16a34a' },
        ]}
        onPress={() => setThumbScanned(true)}
      >
        <Text style={styles.scanText}>
          {thumbScanned ? 'Thumb Scan Confirmed ✓' : 'Confirm Thumb Scan'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={proceedVerification}>
        <Text style={styles.buttonText}>Proceed</Text>
      </TouchableOpacity>
    </View>
  );
}
