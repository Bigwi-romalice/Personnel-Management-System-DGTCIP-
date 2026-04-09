import { Link, useLocation } from 'react-router-dom';
import {
    Users,
    Calendar,
    BarChart3,
    ShieldCheck,
    LayoutDashboard,
    TrendingUp,
    Clock,
    Library,
    Wrench,
    MessageSquare,
    Target
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from 'react-i18next';

interface SidebarItemProps {
    icon: React.ElementType;
    label: string;
    to: string;
    active: boolean;
    onClick?: () => void;
}

const SidebarItem = ({ icon: Icon, label, to, active, onClick }: SidebarItemProps) => {
    const { i18n } = useTranslation();
    const isRtl = i18n.resolvedLanguage === 'ar';

    return (
        <Link
            to={to}
            onClick={(e) => {
                if (onClick) {
                    e.preventDefault();
                    onClick();
                }
            }}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${isRtl ? 'space-x-reverse' : ''} ${active
                ? 'bg-premium-accent text-white shadow-lg shadow-blue-500/30'
                : 'text-slate-500 hover:bg-slate-100'
                }`}
        >
            <Icon size={20} />
            <span className="font-medium">{label}</span>
        </Link>
    );
};

const Sidebar = () => {
    const location = useLocation();
    const { user } = useAuth();
    const { t, i18n } = useTranslation();
    const isRtl = i18n.resolvedLanguage === 'ar';

    const role = user?.role;
    const isAdmin = role === 'ADMIN';
    const isHR = role === 'HR';
    const isSupervisor = role === 'SUPERVISOR';
    const isITAssistance = role === 'IT_ASSISTANCE';

    const isManagement = isAdmin || isHR;
    const isOperational = isAdmin || isHR || isSupervisor;
    const hasAnalyticsAccess = isAdmin || isHR || isSupervisor;

    return (
        <aside className={`w-64 h-screen bg-white border-r border-slate-100 flex flex-col p-4 fixed top-0 z-50 ${isRtl ? 'right-0 border-l border-r-0' : 'left-0'}`}>
            <div className={`flex items-center space-x-3 px-4 py-6 mb-8 ${isRtl ? 'space-x-reverse' : ''}`}>
                <div className="w-10 h-10 bg-premium-accent rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <ShieldCheck className="text-white" size={24} />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-premium-blue tracking-tight">DGTCP</h1>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-widest">{t('hrManagement', { defaultValue: 'HR Management' })}</p>
                </div>
            </div>

            <nav className="flex-1 space-y-2 overflow-y-auto">
                {!isITAssistance && (
                    <SidebarItem icon={LayoutDashboard} label={t('dashboard')} to="/" active={location.pathname === '/'} />
                )}

                {(isManagement || isSupervisor) && (
                    <SidebarItem icon={Users} label={t('employees')} to="/employees" active={location.pathname === '/employees' || location.pathname === '/register-employee'} />
                )}

                <SidebarItem icon={Calendar} label={t('attendance')} to="/attendance" active={location.pathname === '/attendance'} />
                <SidebarItem icon={Clock} label={t('leaveRequests')} to="/leave" active={location.pathname === '/leave'} />
                <SidebarItem icon={Library} label={t('instLibrary')} to="/institutional" active={location.pathname === '/institutional'} />

                <SidebarItem
                    icon={isOperational ? TrendingUp : Target}
                    label={isOperational ? t('performance') : t('myGoals', { defaultValue: 'My Goals' })}
                    to="/performance"
                    active={location.pathname === '/performance'}
                />

                {hasAnalyticsAccess && (
                    <SidebarItem icon={BarChart3} label={t('analytics')} to="/analytics" active={location.pathname === '/analytics'} />
                )}

                <SidebarItem icon={MessageSquare} label={t('coordination')} to="/coordination" active={location.pathname === '/coordination'} />

                {(isITAssistance || isAdmin) && (
                    <>
                        <div className="pt-4 pb-2 px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('systemTools')}</div>
                        <SidebarItem icon={Wrench} label={t('userAccounts')} to="/settings" active={location.pathname === '/settings'} />
                    </>
                )}
            </nav>
        </aside>
    );
};

export default Sidebar;
