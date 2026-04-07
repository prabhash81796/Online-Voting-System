import React, { createContext, useContext, useEffect, useState } from 'react';
import { Language, getTranslation } from '../utils/localization';
import { UserStorage } from '../utils/userStorage';

type LanguageContextType = {
    language: Language;
    setLanguage: (lang: Language) => Promise<void>;
    t: any;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [language, setLanguageState] = useState<Language>('en');

    useEffect(() => {
        const loadLang = async () => {
            const stored = await UserStorage.getLanguage();
            if (stored) setLanguageState(stored as Language);
        };
        loadLang();
    }, []);

    const setLanguage = async (lang: Language) => {
        setLanguageState(lang);
        await UserStorage.saveLanguage(lang);
    };

    const t = getTranslation(language);

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
    return context;
};
