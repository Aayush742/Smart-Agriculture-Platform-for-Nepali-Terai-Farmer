import { createContext, useState, useContext, useEffect } from 'react';

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
    const [language, setLanguage] = useState(() => {
        const saved = localStorage.getItem('agri_language');
        return saved || 'en';
    });

    useEffect(() => {
        localStorage.setItem('agri_language', language);
        // Apply a body class so CSS can switch fonts/styles
        document.body.classList.toggle('lang-ne', language === 'ne');
        document.body.classList.toggle('lang-en', language === 'en');
        // Keep <html lang="..."> aligned for accessibility
        document.documentElement.setAttribute('lang', language === 'ne' ? 'ne' : 'en');
    }, [language]);

    const toggleLanguage = () => {
        setLanguage(prev => prev === 'en' ? 'ne' : 'en');
    };

    return (
        <LanguageContext.Provider value={{ language, toggleLanguage }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within LanguageProvider');
    }
    return context;
};

