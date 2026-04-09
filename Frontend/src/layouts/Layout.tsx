import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';

const Layout = () => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';

    useEffect(() => {
        document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
        document.documentElement.lang = i18n.language;
    }, [i18n.language, isRtl]);

    return (
        <div className={`min-h-screen bg-premium-gray transition-colors duration-300 ${isRtl ? 'font-arabic' : 'font-inter'}`} dir={isRtl ? 'rtl' : 'ltr'}>
            <Sidebar />
            <div className={isRtl ? 'pr-64' : 'pl-64'}>
                <Navbar />
                <main className="pt-20 p-8 min-h-[calc(100vh-80px)]">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default Layout;
