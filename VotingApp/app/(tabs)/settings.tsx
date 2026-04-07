import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { BorderRadius, Colors, Shadow, Spacing } from '../../constants/theme';
import { useLanguage } from '../../context/LanguageContext';
import { detectLanguageByLocation, Language } from '../../utils/localization';
import { UserStorage } from '../../utils/userStorage';

const BACKEND_URL = "http://10.97.147.195:3000";

const FAQS = [
    {
        q: "How do I cast my vote?",
        a: "Select your preferred candidate on the 'Official Ballot' screen and slide the toggle at the bottom to confirm."
    },
    {
        q: "Is my vote anonymous?",
        a: "Yes. Your vote is recorded on the blockchain using a cryptographic hash of your identity, ensuring privacy while being immutable."
    },
    {
        q: "Can I vote twice?",
        a: "No. The system validates your identity against both our database and the blockchain to ensure one-vote-per-citizen enforcement."
    },
    {
        q: "What if I face a technical issue?",
        a: "You can submit a complaint using the form below. Our support team will review and resolve it promptly."
    }
];

export default function SettingsScreen() {
    const [aadhaar, setAadhaar] = useState("");
    const [mobile, setMobile] = useState("");
    const [complaintText, setComplaintText] = useState("");
    const [complaintCategory, setComplaintCategory] = useState("Voting Issue");
    const [isAutoLang, setIsAutoLang] = useState(true);
    const [loading, setLoading] = useState(false);
    const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

    const router = useRouter();
    const { language, setLanguage, t } = useLanguage();

    useEffect(() => {
        loadProfile();
        if (isAutoLang) {
            handleAutoLanguage();
        }
    }, []);

    const loadProfile = async () => {
        const creds = await UserStorage.getCredentials();
        setAadhaar(creds.aadhaar || "Voter Identity Hidden");
        setMobile(creds.mobile || "Phone Not Linked");
    };

    const handleAutoLanguage = async () => {
        const detected = await detectLanguageByLocation();
        await setLanguage(detected);
    };

    const handleLogout = async () => {
        Alert.alert(
            "Confirm Logout",
            "Are you sure you want to exit? You will need to re-authenticate to vote.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Logout",
                    style: "destructive",
                    onPress: async () => {
                        await UserStorage.clearCredentials();
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        router.replace('/login');
                    }
                }
            ]
        );
    };

    const submitComplaint = async () => {
        if (!complaintText) {
            Alert.alert("Required", "Please describe your issue.");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${BACKEND_URL}/complaints`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    aadhaar,
                    category: complaintCategory,
                    description: complaintText
                })
            });

            const result = await response.json();
            if (result.success) {
                Alert.alert("Success", "Your complaint has been logged. Ticket: #" + Math.floor(1000 + Math.random() * 9000));
                setComplaintText("");
            }
        } catch (err) {
            Alert.alert("Error", "Unable to submit complaint. Check connection.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <View style={styles.header}>
                <Text style={styles.title}>{t.settings}</Text>
            </View>

            {/* Voter Profile Card */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>{t.voterProfile}</Text>
                <View style={styles.profileCard}>
                    <View style={styles.profileIcon}>
                        <Ionicons name="person" size={30} color={Colors.light.primary} />
                    </View>
                    <View>
                        <Text style={styles.profileLabel}>Aadhaar ID (Secure)</Text>
                        <Text style={styles.profileValue}>
                            {aadhaar.length > 8 ? `XXXX-XXXX-${aadhaar.slice(-4)}` : aadhaar}
                        </Text>
                        <Text style={[styles.profileLabel, { marginTop: 8 }]}>Mobile Number</Text>
                        <Text style={styles.profileValue}>+91 {mobile}</Text>
                    </View>
                </View>
            </View>

            {/* Language Settings */}
            <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>{t.language}</Text>
                    <View style={styles.autoToggle}>
                        <Text style={styles.autoLabel}>Auto-detect</Text>
                        <Switch
                            value={isAutoLang}
                            onValueChange={(val) => {
                                setIsAutoLang(val);
                                if (val) handleAutoLanguage();
                            }}
                            trackColor={{ false: '#cbd5e1', true: Colors.light.primary + '80' }}
                            thumbColor={isAutoLang ? Colors.light.primary : '#f4f3f4'}
                        />
                    </View>
                </View>

                <View style={styles.languageRow}>
                    {(['en', 'hi', 'te'] as Language[]).map((lang) => (
                        <TouchableOpacity
                            key={lang}
                            style={[
                                styles.langButton,
                                language === lang && styles.langButtonActive
                            ]}
                            onPress={() => {
                                setLanguage(lang);
                                setIsAutoLang(false);
                                UserStorage.saveLanguage(lang); // 💾 Save choice
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            }}
                        >
                            <Text style={[
                                styles.langText,
                                language === lang && styles.langTextActive
                            ]}>
                                {lang === 'en' ? 'English' : lang === 'hi' ? 'हिंदी' : 'తెలుగు'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
                {isAutoLang && <Text style={styles.hint}>{t.locationLanguageNote}</Text>}
            </View>

            {/* Help & Support (FAQ) */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>{t.faq}</Text>
                {FAQS.map((faq, index) => (
                    <TouchableOpacity
                        key={index}
                        style={styles.faqItem}
                        onPress={() => setExpandedFaq(expandedFaq === index ? null : index)}
                    >
                        <View style={styles.faqHeader}>
                            <Text style={styles.faqQuestion}>{faq.q}</Text>
                            <Ionicons
                                name={expandedFaq === index ? "chevron-up" : "chevron-down"}
                                size={18}
                                color={Colors.light.textMuted}
                            />
                        </View>
                        {expandedFaq === index && (
                            <Text style={styles.faqAnswer}>{faq.a}</Text>
                        )}
                    </TouchableOpacity>
                ))}
            </View>

            {/* Complaint System */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>{t.submitComplaint}</Text>
                <View style={styles.complaintBox}>
                    <Text style={styles.inputLabel}>Select Category</Text>
                    <View style={styles.categoryRow}>
                        {['Voting Issue', 'Technical', 'Identity'].map((cat) => (
                            <TouchableOpacity
                                key={cat}
                                style={[
                                    styles.catChip,
                                    complaintCategory === cat && styles.catChipActive
                                ]}
                                onPress={() => setComplaintCategory(cat)}
                            >
                                <Text style={[
                                    styles.catText,
                                    complaintCategory === cat && styles.catTextActive
                                ]}>{cat}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TextInput
                        style={styles.textArea}
                        placeholder="Describe the problem you are facing..."
                        multiline
                        numberOfLines={4}
                        value={complaintText}
                        onChangeText={setComplaintText}
                    />

                    <TouchableOpacity
                        style={[styles.submitButton, loading && { opacity: 0.7 }]}
                        onPress={submitComplaint}
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : (
                            <>
                                <Text style={styles.submitText}>Report Issue</Text>
                                <Ionicons name="send" size={16} color="#fff" style={{ marginLeft: 8 }} />
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={20} color="#ef4444" />
                <Text style={styles.logoutText}>{t.logout}</Text>
            </TouchableOpacity>

            <Text style={styles.footerText}>Election Commission Dashboard v1.0.4</Text>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    content: {
        padding: Spacing.xl,
        paddingTop: Platform.OS === 'ios' ? 70 : 50,
        paddingBottom: 40,
    },
    header: {
        marginBottom: Spacing.xl,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        color: Colors.light.text,
    },
    section: {
        marginBottom: Spacing.xl,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.light.text,
        marginBottom: Spacing.md,
    },
    profileCard: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        ...Shadow.sm,
        alignItems: 'center',
    },
    profileIcon: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: Colors.light.primary + '10',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Spacing.lg,
    },
    profileLabel: {
        fontSize: 11,
        color: Colors.light.textMuted,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    profileValue: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.light.text,
    },
    autoToggle: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    autoLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.light.textMuted,
        marginRight: 8,
    },
    languageRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    langButton: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: BorderRadius.md,
        backgroundColor: '#f1f5f9',
        marginHorizontal: 4,
    },
    langButtonActive: {
        backgroundColor: Colors.light.primary,
    },
    langText: {
        fontWeight: '700',
        color: Colors.light.text,
    },
    langTextActive: {
        color: '#fff',
    },
    hint: {
        fontSize: 12,
        color: Colors.light.success,
        marginTop: 8,
        fontWeight: '600',
        textAlign: 'center',
    },
    faqItem: {
        backgroundColor: '#fff',
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        marginBottom: 8,
        ...Shadow.sm,
    },
    faqHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    faqQuestion: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.light.text,
        flex: 1,
        marginRight: 10,
    },
    faqAnswer: {
        fontSize: 14,
        color: Colors.light.textMuted,
        marginTop: 10,
        lineHeight: 20,
    },
    complaintBox: {
        backgroundColor: '#fff',
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        ...Shadow.sm,
    },
    inputLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.light.textMuted,
        marginBottom: 8,
    },
    categoryRow: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    catChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        backgroundColor: '#f1f5f9',
        marginRight: 8,
    },
    catChipActive: {
        backgroundColor: Colors.light.secondary,
    },
    catText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.light.text,
    },
    catTextActive: {
        color: '#fff',
    },
    textArea: {
        backgroundColor: '#f8fafc',
        borderRadius: BorderRadius.md,
        padding: 12,
        fontSize: 15,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        height: 100,
        textAlignVertical: 'top',
    },
    submitButton: {
        backgroundColor: Colors.light.primary,
        padding: 16,
        borderRadius: BorderRadius.md,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: Spacing.md,
    },
    submitText: {
        color: '#fff',
        fontWeight: '800',
        fontSize: 15,
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        marginTop: Spacing.md,
    },
    logoutText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#ef4444',
        marginLeft: 8,
    },
    footerText: {
        textAlign: 'center',
        fontSize: 12,
        color: Colors.light.textMuted,
        marginTop: 20,
    },
});
