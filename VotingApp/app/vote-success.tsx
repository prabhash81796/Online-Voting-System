import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, Shadow, Spacing } from '../constants/theme';

export default function VoteSuccess() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    transactionHash?: string;
    explorerUrl?: string;
    partyName?: string;
  }>();

  useEffect(() => {
    // Keep the success screen visible for longer to allow reading the receipt
    const timer = setTimeout(() => {
      // router.replace('/'); 
    }, 10000);

    return () => clearTimeout(timer);
  }, []);

  const openExplorer = () => {
    if (params.explorerUrl) {
      Linking.openURL(params.explorerUrl);
    }
  };

  const currentDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.successBadge}>
            <Ionicons name="checkmark-circle" size={80} color={Colors.light.success} />
          </View>
          <Text style={styles.title}>Vote Recorded</Text>
          <Text style={styles.subtitle}>Your digital ballot has been secured</Text>
        </View>

        <View style={styles.receiptCard}>
          <View style={styles.receiptHeader}>
            <Text style={styles.receiptTitle}>OFFICIAL VOTER RECEIPT</Text>
            <Text style={styles.receiptDate}>{currentDate}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.receiptRow}>
            <Text style={styles.label}>CANDIDATE / PARTY</Text>
            <Text style={styles.value}>{params.partyName || 'N/A'}</Text>
          </View>

          <View style={styles.receiptRow}>
            <Text style={styles.label}>TRANSACTION STATUS</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>VERIFIED ON CHAIN</Text>
            </View>
          </View>

          <View style={styles.receiptRow}>
            <Text style={styles.label}>TX HASH</Text>
            <Text style={styles.hashText} numberOfLines={1} ellipsizeMode="middle">
              {params.transactionHash || '0x...'}
            </Text>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.explorerLink} onPress={openExplorer}>
            <Ionicons name="globe-outline" size={18} color={Colors.light.primary} />
            <Text style={styles.explorerLinkLabel}>View Source Proof on Blockchain</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.light.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.safetyBox}>
          <Ionicons name="shield-half-outline" size={24} color={Colors.light.success} />
          <View style={styles.safetyContent}>
            <Text style={styles.safetyTitle}>Immutable Record</Text>
            <Text style={styles.safetyText}>
              This receipt confirms your vote is permanently stored in the decentralized ledger.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.doneButton}
          onPress={() => router.replace('/(tabs)')}
        >
          <Text style={styles.doneButtonText}>Continue & Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    padding: Spacing.xl,
    paddingTop: 80,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  successBadge: {
    marginBottom: Spacing.md,
    ...Shadow.md,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.light.text,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.light.textMuted,
    marginTop: 4,
  },
  receiptCard: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    ...Shadow.md,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  receiptHeader: {
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  receiptTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.light.primary,
    letterSpacing: 2,
  },
  receiptDate: {
    fontSize: 14,
    color: Colors.light.textMuted,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: Spacing.md,
    width: '100%',
  },
  receiptRow: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.light.textMuted,
    letterSpacing: 1,
    marginBottom: 4,
  },
  value: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.light.text,
  },
  statusBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.light.success,
  },
  hashText: {
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: Colors.light.text,
    backgroundColor: '#f8fafc',
    padding: 8,
    borderRadius: 8,
  },
  explorerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  explorerLinkLabel: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  safetyBox: {
    flexDirection: 'row',
    backgroundColor: '#f0fdf4',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.xl,
    alignItems: 'center',
    width: '100%',
  },
  safetyContent: {
    marginLeft: 12,
    flex: 1,
  },
  safetyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#065f46',
  },
  safetyText: {
    fontSize: 12,
    color: '#065f46',
    marginTop: 2,
  },
  doneButton: {
    backgroundColor: Colors.light.primary,
    width: '100%',
    padding: 18,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    marginTop: Spacing.xxl,
    marginBottom: Spacing.xl,
  },
  doneButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
