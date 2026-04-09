import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enTranslations from './locales/en.json';
import frTranslations from './locales/fr.json';
import arTranslations from './locales/ar.json';

const getSafeTranslation = (obj: any) => {
    // If it's an ESM module with a default export, use that
    const data = obj?.default || obj;
    // If the JSON itself has a "translation" top-level key, use it
    if (data?.translation) return data.translation;
    return data;
};

const resources = {
    en: { translation: getSafeTranslation(enTranslations) },
    fr: { translation: getSafeTranslation(frTranslations) },
    ar: { translation: getSafeTranslation(arTranslations) }
};

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,
        fallbackLng: 'en',
        load: 'languageOnly',
        supportedLngs: ['en', 'fr', 'ar'],
        interpolation: {
            escapeValue: false
        },
        detection: {
            order: ['localStorage', 'navigator'],
            caches: ['localStorage']
        }
    });

export default i18n;
