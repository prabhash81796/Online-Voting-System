import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function ThumbCaptureScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Thumb Verification</Text>

      <View style={styles.thumbBox}>
        <Text style={styles.thumbIcon}>👆</Text>
        <Text style={styles.thumbText}>Place your thumb on the sensor</Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push('/register-success')}
      >
        <Text style={styles.buttonText}>Done</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 30,
  },
  thumbBox: {
    width: '100%',
    borderWidth: 2,
    borderColor: '#2563eb',
    borderRadius: 10,
    padding: 30,
    alignItems: 'center',
    marginBottom: 30,
  },
  thumbIcon: {
    fontSize: 50,
    marginBottom: 10,
  },
  thumbText: {
    fontSize: 16,
    color: '#444',
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 8,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
