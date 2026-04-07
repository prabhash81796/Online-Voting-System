import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Helper functions for storing/retrieving user credentials
 * Used to maintain login state across screens
 */

const STORAGE_KEYS = {
    AADHAAR: 'user_aadhaar',
    MOBILE: 'user_mobile',
    IS_LOGGED_IN: 'is_logged_in',
};

export const UserStorage = {
    /**
     * Save user credentials after successful login
     */
    async saveCredentials(aadhaar: string, mobile: string) {
        try {
            await AsyncStorage.multiSet([
                [STORAGE_KEYS.AADHAAR, aadhaar],
                [STORAGE_KEYS.MOBILE, mobile],
                [STORAGE_KEYS.IS_LOGGED_IN, 'true'],
            ]);
            return true;
        } catch (error) {
            console.error('Error saving credentials:', error);
            return false;
        }
    },

    /**
     * Get stored credentials
     */
    async getCredentials() {
        try {
            const values = await AsyncStorage.multiGet([
                STORAGE_KEYS.AADHAAR,
                STORAGE_KEYS.MOBILE,
                STORAGE_KEYS.IS_LOGGED_IN,
            ]);

            const aadhaar = values[0][1];
            const mobile = values[1][1];
            const isLoggedIn = values[2][1] === 'true';

            if (isLoggedIn && aadhaar && mobile) {
                return { aadhaar, mobile, isLoggedIn: true };
            }

            return { aadhaar: null, mobile: null, isLoggedIn: false };
        } catch (error) {
            console.error('Error getting credentials:', error);
            return { aadhaar: null, mobile: null, isLoggedIn: false };
        }
    },

    /**
     * Clear credentials on logout
     */
    async clearCredentials() {
        try {
            await AsyncStorage.multiRemove([
                STORAGE_KEYS.AADHAAR,
                STORAGE_KEYS.MOBILE,
                STORAGE_KEYS.IS_LOGGED_IN,
            ]);
            return true;
        } catch (error) {
            console.error('Error clearing credentials:', error);
            return false;
        }
    },

    /**
     * Check if user is logged in
     */
    async isLoggedIn() {
        try {
            const value = await AsyncStorage.getItem(STORAGE_KEYS.IS_LOGGED_IN);
            return value === 'true';
        } catch (error) {
            console.error('Error checking login status:', error);
            return false;
        }
    },

    /**
     * Set app language
     */
    async saveLanguage(lang: string) {
        try {
            await AsyncStorage.setItem('app_language', lang);
            return true;
        } catch (error) {
            console.error('Error saving language:', error);
            return false;
        }
    },

    /**
     * Get app language
     */
    async getLanguage() {
        try {
            return await AsyncStorage.getItem('app_language');
        } catch (error) {
            return null;
        }
    }
};
