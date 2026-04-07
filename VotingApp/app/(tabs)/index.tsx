import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { BorderRadius, Colors, Shadow, Spacing } from '../../constants/theme';
import { useLanguage } from '../../context/LanguageContext';

const BACKEND_URL = "http://10.97.147.195:3000";
const { width } = Dimensions.get('window');

const PARTY_COLORS: { [key: string]: string } = {
  "BJP": "#FF9933",
  "Congress": "#138808",
  "AAP": "#0066CC",
  "TDP": "#FFED00",
  "YSRCP": "#1569C7",
  "NOTA": "#1e293b",
};
export default function HomeScreen() {
  const { t } = useLanguage();
  const router = useRouter();

  return (
    <ScrollView
      style={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.headerSubtitle}>{t.welcome}</Text>
        <Text style={styles.headerTitle}>Bharat Vote</Text>
        <Text style={styles.headerDesc}>Secure. Transparent. Immutable.</Text>

        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>System Online</Text>
          </View>
          <Text style={styles.statusSubtext}>Blockchain Connected (Polygon Mumbai)</Text>
        </View>
      </View>

      <View style={styles.voterPortal}>
        <Text style={styles.portalTitle}>{t.identityEnrollment}</Text>
        <Text style={styles.portalSubtitle}>Participate in the democratic process</Text>

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.actionButton, styles.loginButton]}
            onPress={() => router.push('/login')}
          >
            <Ionicons name="log-in-outline" size={20} color="#fff" />
            <Text style={styles.buttonText}>{t.login}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.registerButton]}
            onPress={() => router.push('/register')}
          >
            <Ionicons name="person-add-outline" size={20} color={Colors.light.primary} />
            <Text style={[styles.buttonText, { color: Colors.light.primary }]}>{t.register}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.infoSection}>
        <View style={styles.infoCard}>
          <Ionicons name="finger-print-outline" size={32} color={Colors.light.primary} />
          <Text style={styles.infoTitle}>Biometric Security</Text>
          <Text style={styles.infoDesc}>Your vote is secured with advanced face recognition technology.</Text>
        </View>
        <View style={styles.infoCard}>
          <Ionicons name="link-outline" size={32} color={Colors.light.primary} />
          <Text style={styles.infoTitle}>Blockchain Ledger</Text>
          <Text style={styles.infoDesc}>Every vote is recorded on the Polygon blockchain for immutability.</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Ionicons name="shield-checkmark" size={16} color={Colors.light.textMuted} />
        <Text style={styles.footerText}>Secured by Polygon Mumbai</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    backgroundColor: Colors.light.primary,
    paddingTop: 80,
    paddingBottom: 60,
    paddingHorizontal: Spacing.xl,
    borderBottomLeftRadius: BorderRadius.xl,
    borderBottomRightRadius: BorderRadius.xl,
    alignItems: 'center',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 36,
    fontWeight: '800',
    textAlign: 'center',
  },
  headerDesc: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 16,
    marginTop: 8,
    fontWeight: '500',
  },
  statusCard: {
    marginTop: 24,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ade80',
    marginRight: 8,
  },
  statusText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  statusSubtext: {
    color: '#e2e8f0',
    fontSize: 10,
    marginTop: 2,
  },
  voterPortal: {
    padding: Spacing.xl,
    backgroundColor: '#fff',
    marginHorizontal: Spacing.xl,
    marginTop: -30,
    borderRadius: BorderRadius.xl,
    ...Shadow.md,
    alignItems: 'center',
  },
  portalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.light.text,
    textAlign: 'center',
  },
  portalSubtitle: {
    fontSize: 14,
    color: Colors.light.textMuted,
    marginTop: 4,
    marginBottom: Spacing.xl,
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    padding: 16,
    borderRadius: BorderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginButton: {
    backgroundColor: Colors.light.primary,
  },
  registerButton: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: Colors.light.primary,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    marginLeft: 8,
  },
  infoSection: {
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  infoCard: {
    backgroundColor: '#fff',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    ...Shadow.sm,
    alignItems: 'center',
    textAlign: 'center',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
    marginTop: 12,
    marginBottom: 4,
  },
  infoDesc: {
    fontSize: 13,
    color: Colors.light.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  footer: {
    paddingBottom: 40,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  footerText: {
    fontSize: 12,
    color: Colors.light.textMuted,
    fontWeight: '600',
    marginLeft: 6,
  }
});

