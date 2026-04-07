import * as Location from 'expo-location';

export type Language = 'en' | 'hi' | 'te';

const translations = {
    en: {
        welcome: "Welcome",
        dashboard: "Live Results",
        vote: "Cast Vote",
        settings: "Settings",
        language: "Language",
        helpSupport: "Help & Support",
        logout: "Logout",
        voterProfile: "Voter Profile",
        submitComplaint: "Submit Complaint",
        faq: "Frequently Asked Questions",
        totalVotes: "Total Votes Cast",
        blockchainSecured: "POLYGON NETWORK SECURED",
        identityEnrollment: "Voter Registration",
        login: "Login",
        register: "Register Now",
        locationLanguageNote: "Language automatically adjusted based on your location.",
    },
    hi: {
        welcome: "स्वागत है",
        dashboard: "लाइव परिणाम",
        vote: "वोट डालें",
        settings: "सेटिंग्स",
        language: "भाषा",
        helpSupport: "सहायता और समर्थन",
        logout: "लॉग आउट",
        voterProfile: "मतदाता प्रोफ़ाइल",
        submitComplaint: "शिकायत दर्ज करें",
        faq: "अक्सर पूछे जाने वाले प्रश्न",
        totalVotes: "कुल डाले गए वोट",
        blockchainSecured: "पॉलीगॉन नेटवर्क सुरक्षित",
        identityEnrollment: "मतदाता पंजीकरण",
        login: "लॉगिन",
        register: "अभी पंजीकरण करें",
        locationLanguageNote: "आपकी स्थिति के आधार पर भाषा स्वचालित रूप से समायोजित की गई है।",
    },
    te: {
        welcome: "స్వాగతం",
        dashboard: "ఫలితాలు",
        vote: "ఓటు వేయండి",
        settings: "సెట్టింగులు",
        language: "భాష",
        helpSupport: "సహాయం",
        logout: "లాగ్ అవుట్",
        voterProfile: "ఓటరు వివరాలు",
        submitComplaint: "ఫిర్యాదు చేయండి",
        faq: "తరచుగా అడిగే ప్రశ్నలు",
        totalVotes: "మొత్తం ఓట్లు",
        blockchainSecured: "బ్లాక్‌చైన్ రక్షణలో ఉంది",
        identityEnrollment: "ఓటరు నమోదు",
        login: "లాగిన్ అవ్వండి",
        register: "నమోదు చేసుకోండి",
        locationLanguageNote: "మీ స్థానం ఆధారంగా భాష మార్చబడింది.",
    }
};

export const getTranslation = (lang: Language) => translations[lang] || translations.en;

export const detectLanguageByLocation = async (): Promise<Language> => {
    try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return 'en';

        const location = await Location.getCurrentPositionAsync({});
        const lat = location.coords.latitude;
        const lon = location.coords.longitude;

        // Simple heuristic for Indian states (Central/North vs South)
        // North/Central (Hindi Belt): latitude > 20
        // South (Telangana/AP): 12 < latitude < 19, 77 < longitude < 84

        if (lat > 20) return 'hi';
        if (lat > 12 && lat < 19 && lon > 77 && lon < 84) return 'te';

        return 'en';
    } catch (error) {
        return 'en';
    }
};
