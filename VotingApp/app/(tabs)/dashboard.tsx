import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { BarChart, PieChart } from 'react-native-chart-kit';
import { BorderRadius, Colors, Shadow, Spacing } from '../../constants/theme';
import { useLanguage } from '../../context/LanguageContext';
import { getTranslation, Language } from '../../utils/localization';
import { UserStorage } from '../../utils/userStorage';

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

export default function DashboardScreen() {
    const [results, setResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [totalVotes, setTotalVotes] = useState(0);
    const [recentVotes, setRecentVotes] = useState<any[]>([]);
    const [language, setLanguage] = useState<Language>('en');
    const router = useRouter();
    const t = getTranslation(language);

    const fetchResults = useCallback(async () => {
        try {
            const response = await fetch(`${BACKEND_URL}/voting-results`);
            const data = await response.json();
            if (data.success) {
                setResults(data.results);

                // Calculate total votes
                const total = data.results.reduce((sum: number, r: any) => sum + r.voteCount, 0);
                setTotalVotes(total);

                // Aggregate all votes for the "audit trail"
                let allVotes: any[] = [];
                data.results.forEach((party: any) => {
                    if (party.votes && Array.isArray(party.votes)) {
                        const partyVotes = party.votes.map((v: any) => ({
                            ...v,
                            partyName: party.partyName,
                            color: PARTY_COLORS[party.partyName] || Colors.light.textMuted
                        }));
                        allVotes = [...allVotes, ...partyVotes];
                    }
                });
                setRecentVotes(allVotes.reverse().slice(0, 5));
            }
        } catch (err) {
            console.error("Dashboard error:", err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchResults();
        const interval = setInterval(fetchResults, 10000);
        return () => clearInterval(interval);
    }, [fetchResults]);

    useEffect(() => {
        const syncLang = async () => {
            const storedLang = await UserStorage.getLanguage();
            if (storedLang) setLanguage(storedLang as Language);
        };
        syncLang();
    }, [refreshing, router]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchResults();
    };

    const pieData = results.map((item) => ({
        name: item.partyName,
        population: item.voteCount,
        color: PARTY_COLORS[item.partyName] || Colors.light.textMuted,
        legendFontColor: Colors.light.text,
        legendFontSize: 12,
    })).filter(item => item.population > 0);

    const barData = {
        labels: results.map(r => r.partyName),
        datasets: [{
            data: results.map(r => r.voteCount)
        }]
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Colors.light.primary} />
                <Text style={styles.loadingText}>Loading Analytics...</Text>
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.light.primary} />
            }
        >
            <View style={styles.header}>
                <Text style={styles.headerSubtitle}>Real-time Analytics</Text>
                <Text style={styles.headerTitle}>Results</Text>

                <View style={styles.summaryCard}>
                    <Text style={styles.totalLabel}>{t.totalVotes}</Text>
                    <Text style={styles.totalValue}>{totalVotes.toLocaleString()}</Text>
                    <View style={styles.blockchainBadge}>
                        <Ionicons name="link" size={14} color={Colors.light.success} />
                        <Text style={styles.blockchainBadgeText}>Blockchain Verified</Text>
                    </View>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Vote Distribution</Text>
                {totalVotes > 0 ? (
                    <View style={styles.chartCard}>
                        <PieChart
                            data={pieData}
                            width={width - (Spacing.xl * 2)}
                            height={220}
                            chartConfig={chartConfig}
                            accessor={"population"}
                            backgroundColor={"transparent"}
                            paddingLeft={"15"}
                            center={[10, 0]}
                            absolute
                        />
                    </View>
                ) : (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyStateText}>Waiting for first vote...</Text>
                    </View>
                )}
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Party Standings</Text>
                <View style={styles.chartCard}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <BarChart
                            data={barData}
                            width={Math.max(width - 40, results.length * 60)}
                            height={220}
                            yAxisLabel=""
                            yAxisSuffix=""
                            chartConfig={chartConfig}
                            verticalLabelRotation={0}
                            fromZero
                            showValuesOnTopOfBars
                        />
                    </ScrollView>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Recent Blockchain Transactions</Text>
                <View style={styles.ledgerCard}>
                    {recentVotes.length > 0 ? (
                        recentVotes.map((vote, index) => (
                            <View key={index} style={styles.ledgerRow}>
                                <View style={[styles.ledgerDot, { backgroundColor: vote.color }]} />
                                <View style={styles.ledgerInfo}>
                                    <Text style={styles.ledgerHash} numberOfLines={1}>
                                        {vote.userId.substring(0, 10)}... • {vote.partyName}
                                    </Text>
                                    <Text style={styles.ledgerTime}>{vote.timestamp}</Text>
                                </View>
                                <Ionicons name="cube-outline" size={16} color={Colors.light.textMuted} />
                            </View>
                        ))
                    ) : (
                        <Text style={styles.emptyStateText}>No transactions yet</Text>
                    )}
                </View>
            </View>

            <View style={styles.footer}>
                <Ionicons name="shield-checkmark" size={16} color={Colors.light.textMuted} />
                <Text style={styles.footerText}>Secured by Polygon Mumbai</Text>
            </View>
        </ScrollView>
    );
}

const chartConfig = {
    backgroundGradientFrom: "#ffffff",
    backgroundGradientTo: "#ffffff",
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(30, 41, 59, ${opacity})`,
    style: {
        borderRadius: 16
    },
    propsForDots: {
        r: "6",
        strokeWidth: "2",
        stroke: "#ffa726"
    }
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.light.background,
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: Colors.light.textMuted,
        fontWeight: '600',
    },
    header: {
        backgroundColor: Colors.light.primary,
        paddingTop: 80,
        paddingBottom: 40,
        paddingHorizontal: Spacing.xl,
        borderBottomLeftRadius: BorderRadius.xl,
        borderBottomRightRadius: BorderRadius.xl,
    },
    headerSubtitle: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 14,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    headerTitle: {
        color: '#fff',
        fontSize: 32,
        fontWeight: '800',
        marginTop: 4,
    },
    summaryCard: {
        backgroundColor: '#fff',
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        marginTop: Spacing.xl,
        alignItems: 'center',
        ...Shadow.md,
    },
    totalLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.light.textMuted,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    totalValue: {
        fontSize: 48,
        fontWeight: '800',
        color: Colors.light.text,
        marginVertical: 4,
    },
    blockchainBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ecfdf5',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 20,
    },
    blockchainBadgeText: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.light.success,
        marginLeft: 6,
    },
    section: {
        padding: Spacing.xl,
        paddingBottom: 0,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.light.text,
        marginBottom: Spacing.md,
    },
    chartCard: {
        backgroundColor: '#fff',
        borderRadius: BorderRadius.xl,
        padding: Spacing.md,
        ...Shadow.sm,
        alignItems: 'center',
        justifyContent: 'center'
    },
    ledgerCard: {
        backgroundColor: '#fff',
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        ...Shadow.sm,
    },
    ledgerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    ledgerDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 12,
    },
    ledgerInfo: {
        flex: 1,
    },
    ledgerHash: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.light.text,
    },
    ledgerTime: {
        fontSize: 12,
        color: Colors.light.textMuted,
        marginTop: 2,
    },
    emptyState: {
        padding: 20,
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: BorderRadius.lg,
    },
    emptyStateText: {
        color: Colors.light.textMuted,
        fontStyle: 'italic',
    },
    footer: {
        paddingBottom: 40,
        paddingTop: 40,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    footerText: {
        fontSize: 12,
        color: Colors.light.textMuted,
        fontWeight: '600',
        marginLeft: 6,
    }
});
