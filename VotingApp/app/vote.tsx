import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView
} from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from 'react-native-reanimated';
import { BorderRadius, Colors, Shadow, Spacing } from '../constants/theme';
import { UserStorage } from '../utils/userStorage';

const { width } = Dimensions.get('window');
const SLIDER_WIDTH = width - (Spacing.xl * 2);
const THUMB_SIZE = 56;
const BACKEND_URL = "http://10.97.147.195:3000";

const PARTIES = [
  { id: 1, name: "BJP", shortName: "BJP", color: "#FF9933", icon: "sunny-outline" },
  { id: 2, name: "Congress", shortName: "INC", color: "#138808", icon: "hand-right-outline" },
  { id: 3, name: "AAP", shortName: "AAP", color: "#0066CC", icon: "color-wand-outline" },
  { id: 4, name: "TDP", shortName: "TDP", color: "#FFED00", icon: "bicycle-outline" },
  { id: 5, name: "YSRCP", shortName: "YSR", color: "#1569C7", icon: "sync-outline" },
  { id: 6, name: "NOTA", shortName: "NOTA", color: "#1e293b", icon: "close-circle-outline" },
];

export default function VoteScreen() {
  const [selectedParty, setSelectedParty] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [aadhaar, setAadhaar] = useState("");
  const [mobile, setMobile] = useState("");
  const router = useRouter();

  // Slider animation state
  const translateX = useSharedValue(0);

  useEffect(() => {
    loadCredentials();
  }, []);

  const loadCredentials = async () => {
    const creds = await UserStorage.getCredentials();
    if (!creds.isLoggedIn) {
      Alert.alert("Authentication Required", "Please login to cast your vote");
      router.replace("/login");
      return;
    }
    setAadhaar(creds.aadhaar || "");
    setMobile(creds.mobile || "");
  };

  const onVoteSuccess = (result: any) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.push({
      pathname: "/vote-success",
      params: {
        transactionHash: result.transactionHash,
        explorerUrl: result.explorerUrl,
        partyName: selectedParty.name
      }
    });
  };

  const castVote = async () => {
    if (!selectedParty) return;
    setLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/cast-vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aadhaar,
          mobile,
          partyId: selectedParty.id
        })
      });

      const result = await response.json();
      if (!result.success) {
        Alert.alert("Vote Failed", result.message || "An error occurred", [
          { text: "OK", onPress: () => router.replace("/(tabs)") }
        ]);
        setLoading(false);
        resetSlider();
        return;
      }

      onVoteSuccess(result);
    } catch (err) {
      Alert.alert("Network Error", "Unable to reach voting server", [
        { text: "OK", onPress: () => router.replace("/(tabs)") }
      ]);
      setLoading(false);
      resetSlider();
    }
  };

  const resetSlider = () => {
    translateX.value = withSpring(0);
  };

  const gesture = Gesture.Pan()
    .onUpdate((e) => {
      if (e.translationX >= 0 && e.translationX <= (SLIDER_WIDTH - THUMB_SIZE - 8)) {
        translateX.value = e.translationX;
      }
    })
    .onEnd((e) => {
      if (e.translationX > (SLIDER_WIDTH - THUMB_SIZE - 40)) {
        translateX.value = withSpring(SLIDER_WIDTH - THUMB_SIZE - 8);
        runOnJS(castVote)();
      } else {
        translateX.value = withSpring(0);
      }
    });

  const animatedThumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.loadingCard}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
          <Text style={styles.loadingText}>Securing Vote on Blockchain</Text>
          <Text style={styles.loadingSubtext}>Generating cryptographic proof...</Text>
        </View>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Official Ballot</Text>
          <Text style={styles.subtitle}>Select one candidate to proceed</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.partyGrid}>
            {PARTIES.map((party) => {
              const isSelected = selectedParty?.id === party.id;
              return (
                <TouchableOpacity
                  key={party.id}
                  style={[
                    styles.partyCard,
                    isSelected && { borderColor: party.color, backgroundColor: party.color + '10' }
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedParty(party);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={[styles.partyIconContainer, { backgroundColor: party.color + '20' }]}>
                    <Ionicons name={party.icon as any} size={32} color={party.color} />
                  </View>
                  <Text style={styles.partyName}>{party.name}</Text>
                  <Text style={styles.partySub}>{party.shortName}</Text>

                  {isSelected && (
                    <View style={styles.checkBadge}>
                      <Ionicons name="checkmark-circle" size={24} color={party.color} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {selectedParty && (
          <View style={styles.votePanel}>
            <View style={styles.confirmationHeader}>
              <Text style={styles.confirmLabel}>Casting vote for</Text>
              <Text style={[styles.confirmParty, { color: selectedParty.color }]}>
                {selectedParty.name}
              </Text>
            </View>

            <View style={styles.sliderTray}>
              <Text style={styles.sliderLabel}>Slide to Cast Vote</Text>
              <GestureDetector gesture={gesture}>
                <Animated.View style={[styles.sliderThumb, animatedThumbStyle]}>
                  <Ionicons name="arrow-forward" size={28} color="#fff" />
                </Animated.View>
              </GestureDetector>
            </View>
          </View>
        )}
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
    padding: Spacing.xl,
  },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: Spacing.md,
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
  scrollContent: {
    padding: Spacing.xl,
    paddingBottom: 180, // Space for the slider panel
  },
  partyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  partyCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    ...Shadow.sm,
  },
  partyIconContainer: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  partyName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
  },
  partySub: {
    fontSize: 12,
    color: Colors.light.textMuted,
    fontWeight: '600',
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  votePanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    padding: Spacing.xl,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    ...Shadow.md,
  },
  confirmationHeader: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  confirmLabel: {
    fontSize: 14,
    color: Colors.light.textMuted,
    fontWeight: '600',
  },
  confirmParty: {
    fontSize: 24,
    fontWeight: '800',
  },
  sliderTray: {
    width: SLIDER_WIDTH,
    height: THUMB_SIZE + 8,
    backgroundColor: '#f1f5f9',
    borderRadius: BorderRadius.full,
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  sliderLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#94a3b8',
  },
  sliderThumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: Colors.light.primary,
    position: 'absolute',
    left: 4,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  loadingCard: {
    padding: Spacing.xl,
    backgroundColor: '#fff',
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
    width: '100%',
    ...Shadow.md,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    marginTop: Spacing.lg,
  },
  loadingSubtext: {
    fontSize: 14,
    color: Colors.light.textMuted,
    marginTop: 4,
  }
});
