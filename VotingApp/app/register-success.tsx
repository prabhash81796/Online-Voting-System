import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function RegisterSuccess() {
  const router = useRouter();

  useEffect(() => {
    setTimeout(() => {
      router.replace('/(tabs)');
    }, 3000);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.check}>✅</Text>
      <Text style={styles.title}>Registration Successful</Text>
      <Text style={styles.subtitle}>
        Your voter registration is completed successfully.
      </Text>
      <Text style={styles.note}>Redirecting to home...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  check: { fontSize: 60, marginBottom: 10 },
  title: { fontSize: 22, fontWeight: 'bold' },
  subtitle: { marginTop: 10, textAlign: 'center' },
  note: { marginTop: 20, color: 'gray' }
});
