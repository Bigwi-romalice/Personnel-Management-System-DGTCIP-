import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Bell, UserCircle, LogOut, X, User, CheckCircle2, Moon, Sun, Languages, Settings } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import api, { API_BASE_URL } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { io } from 'socket.io-client';

const Navbar = () => {
    const navigate = useNavigate();
    const { theme, toggleTheme } = useTheme();
    const { user, logout } = useAuth();
    const { t, i18n } = useTranslation();
    const isRtl = i18n.resolvedLanguage === 'ar';
    const [showNotifications, setShowNotifications] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [showLangMenu, setShowLangMenu] = useState(false);
    const notificationRef = useRef<HTMLDivElement>(null);
    const profileRef = useRef<HTMLDivElement>(null);
    const langRef = useRef<HTMLDivElement>(null);

    const changeLanguage = (lng: string) => {
        i18n.changeLanguage(lng);
        document.dir = lng === 'ar' ? 'rtl' : 'ltr';
        setShowLangMenu(false);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
                setShowNotifications(false);
            }
            if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
                setShowProfileMenu(false);
            }
            if (langRef.current && !langRef.current.contains(event.target as Node)) {
                setShowLangMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const getDisplayName = () => {
        if (user?.employee) {
            return `${user.employee.firstName} ${user.employee.lastName}`;
        }
        return user?.email?.split('@')[0] || 'User';
    };

    const getDisplayRole = () => {
        return user?.role || 'Guest';
    };

    const formatRole = (role: string) => {
        const keyMap: Record<string, string> = {
            'STAFF': 'staff',
            'SUPERVISOR': 'supervisor',
            'HR': 'hrOfficer',
            'ADMIN': 'admin',
            'IT_ASSISTANCE': 'itAssistance'
        };
        const key = keyMap[role];
        const defaultName = role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        return key ? t(key, { defaultValue: defaultName }) : defaultName;
    };

    interface NotificationItem {
        id: string;
        message: string;
        read: boolean;
        type?: string;
        createdAt: string;
    }

    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [latestNotification, setLatestNotification] = useState<NotificationItem | null>(null);

    useEffect(() => {
        if (!user) return;

        const fetchNotifications = async () => {
            try {
                const res = await api.get('/notifications');
                const fetched = res.data;

                setNotifications(prev => {
                    if (prev.length > 0) {
                        const newUnread = fetched.filter((f: NotificationItem) => !f.read && !prev.find(p => p.id === f.id));
                        if (newUnread.length > 0) {
                            setLatestNotification(newUnread[0]);
                            setTimeout(() => setLatestNotification(null), 7000);
                        }
                    }
                    return fetched;
                });
                setUnreadCount(fetched.filter((n: NotificationItem) => !n.read).length);
            } catch (err) {
                console.error("Error fetching notifications", err);
            }
        };

        fetchNotifications();
        const interval = setInterval(fetchNotifications, 60000); // 1 minute interval

        // Initialize Socket.io connection
        const newSocket = io(API_BASE_URL.replace('/api', ''), {
            transports: ['websocket'],
        });

        newSocket.on('connect', () => {
            // Join role room
            if (user) {
                newSocket.emit('join', { role: user.role, id: user.id });
            }
        });

        newSocket.on('new_notification', (data: NotificationItem) => {
            setNotifications(prev => {
                // Check if it already exists
                if (!prev.find(p => p.id === data.id)) {
                    setLatestNotification(data);
                    setTimeout(() => setLatestNotification(null), 7000);
                    setUnreadCount(count => count + 1);
                    return [data, ...prev];
                }
                return prev;
            });
        });

        return () => {
            clearInterval(interval);
            if (newSocket) newSocket.disconnect();
        };
    }, [user]);

    const markAsRead = async (id: string) => {
        try {
            await api.put(`/notifications/${id}/read`);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (err) {
            console.error("Error marking notification as read", err);
        }
    };

    const markAllAsRead = async () => {
        try {
            await api.put('/notifications/read-all');
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            setUnreadCount(0);
        } catch (err) {
            console.error("Error marking all notifications as read", err);
        }
    };

    const handleNotificationClick = (n: NotificationItem) => {
        if (!n.read) {
            markAsRead(n.id);
        }
        setShowNotifications(false);
        setLatestNotification(null);

        switch (n.type) {
            case 'EVALUATION':
            case 'GOAL':
                navigate('/performance');
                break;
            case 'MESSAGE':
                navigate('/coordination');
                break;
            case 'ATTENDANCE_CHECKIN':
            case 'ATTENDANCE_CHECKOUT':
                navigate('/attendance');
                break;
            default:
                if (n.message.toLowerCase().includes('leave')) {
                    navigate('/leave');
                } else if (n.message.toLowerCase().includes('document')) {
                    navigate('/employees');
                }
                break;
        }
    };

    return (
        <header className={`h-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 fixed top-0 z-40 flex items-center justify-between px-8 transition-colors duration-300 ${isRtl ? 'left-0 right-64 border-l' : 'right-0 left-64'}`}>
            <div className="relative w-96">
                <Search className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isRtl ? 'right-3' : 'left-3'}`} size={18} />
                <input
                    type="text"
                    placeholder={t('searchPlaceholder', { defaultValue: 'Search employees, documents...' })}
                    className={`w-full py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-xl text-sm focus:ring-2 focus:ring-premium-accent/20 transition-all text-slate-700 dark:text-slate-200 ${isRtl ? 'pr-10 pl-4' : 'pl-10 pr-4'}`}
                />
            </div>

            <div className={`flex items-center ${isRtl ? 'space-x-reverse space-x-4' : 'space-x-4'}`}>
                {/* Language Switcher */}
                <div className="relative" ref={langRef}>
                    <button
                        onClick={() => setShowLangMenu(!showLangMenu)}
                        className={`p-2 rounded-full transition-all duration-200 ${showLangMenu ? 'bg-premium-accent/10 text-premium-accent' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                        title={t('chooseLanguage')}
                    >
                        <Languages size={20} />
                    </button>

                    {showLangMenu && (
                        <div className={`absolute top-full mt-3 w-40 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 py-2 animate-in fade-in zoom-in duration-200 ${isRtl ? 'left-0 origin-top-left' : 'right-0 origin-top-right'}`}>
                            <button
                                onClick={() => changeLanguage('en')}
                                className={`w-full px-4 py-2.5 flex items-center justify-between text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${i18n.resolvedLanguage?.startsWith('en') ? 'text-premium-accent' : 'text-slate-600 dark:text-slate-300'}`}
                            >
                                <span>English</span>
                                {i18n.resolvedLanguage?.startsWith('en') && <CheckCircle2 size={14} />}
                            </button>
                            <button
                                onClick={() => changeLanguage('fr')}
                                className={`w-full px-4 py-2.5 flex items-center justify-between text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${i18n.resolvedLanguage?.startsWith('fr') ? 'text-premium-accent' : 'text-slate-600 dark:text-slate-300'}`}
                            >
                                <span>Français</span>
                                {i18n.resolvedLanguage?.startsWith('fr') && <CheckCircle2 size={14} />}
                            </button>
                            <button
                                onClick={() => changeLanguage('ar')}
                                className={`w-full px-4 py-2.5 flex items-center justify-between text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${i18n.resolvedLanguage?.startsWith('ar') ? 'text-premium-accent' : 'text-slate-600 dark:text-slate-300'}`}
                            >
                                <span className="font-arabic">العربية</span>
                                {i18n.resolvedLanguage?.startsWith('ar') && <CheckCircle2 size={14} />}
                            </button>
                        </div>
                    )}
                </div>

                {/* Theme Toggle */}
                <button
                    onClick={toggleTheme}
                    className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200"
                    title={theme === 'light' ? t('switchToDark', { defaultValue: 'Switch to Dark Mode' }) : t('switchToLight', { defaultValue: 'Switch to Light Mode' })}
                >
                    {theme === 'light' ? <Moon size={20} /> : <Sun size={20} className="text-amber-400" />}
                </button>

                {/* Notifications */}
                <div className="relative" ref={notificationRef}>
                    <button
                        onClick={() => setShowNotifications(!showNotifications)}
                        className={`relative p-2 rounded-full transition-all duration-200 ${showNotifications ? 'bg-premium-accent/10 text-premium-accent' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                    >
                        <Bell />
                        {unreadCount > 0 && (
                            <span className="absolute top-2 right-2 flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-premium-red opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-premium-red border border-white dark:border-slate-900"></span>
                            </span>
                        )}
                    </button>

                    {/* Auto-popup for new notifications */}
                    {latestNotification && !showNotifications && (
                        <div 
                            onClick={() => handleNotificationClick(latestNotification)}
                            className={`cursor-pointer absolute top-full mt-3 w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-[0_10px_40px_-10px_rgba(37,99,235,0.3)] border-2 border-premium-accent/20 p-4 animate-in slide-in-from-top-4 fade-in duration-300 z-50 ${isRtl ? 'left-0' : 'right-0'}`}
                        >
                            <div className="flex items-start gap-4">
                                <div className="p-2 bg-premium-accent/10 text-premium-accent rounded-xl">
                                    <Bell size={20} className="animate-bounce" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-[10px] font-black text-premium-accent uppercase tracking-widest mb-1">{t('newNotification')}</p>
                                    <p className="text-sm font-bold text-premium-blue dark:text-white line-clamp-2">{latestNotification.message}</p>
                                </div>
                                <button 
                                    onClick={(e) => { 
                                        e.stopPropagation(); 
                                        setLatestNotification(null); 
                                    }} 
                                    className="text-slate-400 hover:text-slate-600 relative z-10"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>
                    )}

                    {showNotifications && (
                        <div className={`absolute top-full mt-3 w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 py-3 animate-in fade-in zoom-in duration-200 ${isRtl ? 'left-0 origin-top-left' : 'right-0 origin-top-right'}`}>
                            <div className="px-4 py-2 border-b border-slate-50 dark:border-slate-800 flex justify-between items-center">
                                <h4 className="font-bold text-premium-blue dark:text-white">{t('notifications')}</h4>
                                {unreadCount > 0 && (
                                    <span className="text-[10px] bg-premium-accent/10 text-premium-accent px-2 py-0.5 rounded-full font-bold">{unreadCount} {t('new')}</span>
                                )}
                            </div>
                            <div className="max-h-96 overflow-y-auto custom-scrollbar">
                                {notifications.length > 0 ? notifications.map((n) => (
                                    <button
                                        key={n.id}
                                        onClick={() => handleNotificationClick(n)}
                                        className={`w-full px-4 py-3 flex items-start space-x-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left ${isRtl ? 'border-r-2 text-right' : 'border-l-2 text-left'} ${n.read ? 'border-transparent opacity-60' : 'border-premium-accent bg-blue-50/30'}`}
                                    >
                                        <div className="mt-1 text-premium-accent">
                                            <Bell size={16} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className={`text-sm ${n.read ? 'font-medium' : 'font-bold'} text-slate-700 dark:text-slate-200 line-clamp-2`}>{n.message}</p>
                                            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-widest mt-1">{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                        </div>
                                        {!n.read && (
                                            <div className="w-2 h-2 rounded-full bg-premium-accent shrink-0 mt-2"></div>
                                        )}
                                    </button>
                                )) : (
                                    <div className="px-4 py-8 text-center text-slate-400">
                                        <CheckCircle2 size={32} className="mx-auto mb-2 opacity-30" />
                                        <p className="text-sm font-bold">{t('allCaughtUp')}</p>
                                    </div>
                                )}
                            </div>
                            <div className="px-4 pt-2 mt-2 border-t border-slate-50 dark:border-slate-800 flex justify-between items-center">
                                <button onClick={markAllAsRead} className="text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-widest">{t('markAllRead')}</button>
                                <button className="py-2 text-xs font-bold text-premium-accent hover:underline">{t('viewAll')}</button>
                            </div>
                        </div>
                    )}
                </div>

                <div className={`flex items-center border-slate-100 dark:border-slate-800 ${isRtl ? 'pr-6 border-r space-x-reverse space-x-4' : 'pl-6 border-l space-x-4'}`}>
                    {/* Profile Dropdown */}
                    <div className="relative" ref={profileRef}>
                        <button
                            onClick={() => setShowProfileMenu(!showProfileMenu)}
                            className="flex items-center space-x-3 text-premium-blue dark:text-white hover:opacity-80 transition-opacity"
                        >
                            <div className={`text-right hidden sm:block ${isRtl ? 'ml-3' : 'mr-3'}`}>
                                <p className="text-sm font-bold leading-tight">{getDisplayName()}</p>
                                <p className="text-[10px] text-slate-400 font-medium">{formatRole(getDisplayRole())}</p>
                            </div>
                            <div className="w-10 h-10 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden border-2 border-white dark:border-slate-800 shadow-sm flex items-center justify-center">
                                {user?.employee?.photo ? (
                                    <img src={`${API_BASE_URL}${user.employee.photo}`} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                    <UserCircle size={40} className="text-slate-400" />
                                )}
                            </div>
                        </button>

                        {showProfileMenu && (
                            <div className={`absolute top-full mt-3 w-56 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 py-2 animate-in fade-in zoom-in duration-200 ${isRtl ? 'left-0 origin-top-left' : 'right-0 origin-top-right'}`}>
                                <div className="px-4 py-3 border-b border-slate-50 dark:border-slate-800">
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{t('signedInAs')}</p>
                                    <p className="text-sm font-bold text-premium-blue dark:text-white truncate">{user?.email}</p>
                                </div>
                                <div className="p-1">
                                    <Link to="/profile" onClick={() => setShowProfileMenu(false)} className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${isRtl ? 'space-x-reverse' : ''}`}>
                                        <User size={18} className="text-slate-400" />
                                        <span className="text-sm font-medium">{t('myProfile')}</span>
                                    </Link>
                                    <Link to="/profile?tab=settings" onClick={() => { setShowProfileMenu(false); }} className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${isRtl ? 'space-x-reverse' : ''}`}>
                                        <Settings size={18} className="text-slate-400" />
                                        <span className="text-sm font-medium">{t('accountSettings')}</span>
                                    </Link>
                                    <div className="h-px bg-slate-50 dark:bg-slate-800 my-1"></div>
                                    <button
                                        onClick={handleLogout}
                                        className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-premium-red hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors ${isRtl ? 'space-x-reverse' : ''}`}
                                    >
                                        <LogOut size={18} />
                                        <span className="text-sm font-bold">{t('logOut')}</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Navbar;
