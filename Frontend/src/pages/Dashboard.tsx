import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import {
    Users,
    UserPlus,
    CalendarClock,
    TrendingUp,
    ArrowUpRight,
    ArrowDownRight,
    Target,
    Clock,
    Award,
    FileText,
    Loader2,
    Bell
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { User } from '../types';

interface StatCardProps {
    title: string;
    value: string | number;
    icon: React.ElementType;
    trend?: 'up' | 'down';
    trendValue?: string;
    color: string;
    symbol?: string;
}

const StatCard = ({ title, value, icon: Icon, trend, trendValue, color, symbol }: StatCardProps) => (
    <div className="premium-card p-6">
        <div className="flex justify-between items-start mb-4">
            <div className={`p-3 rounded-xl ${color} bg-opacity-10 text-${color.replace('bg-', '')}`}>
                <Icon size={24} />
            </div>
            {trend && (
                <div className={`flex items-center space-x-1 text-xs font-bold ${trend === 'up' ? 'text-blue-500' : 'text-slate-400'}`}>
                    <span>{trend === 'up' ? '+' : '-'}{trendValue}%</span>
                    {trend === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                </div>
            )}
        </div>
        <p className="text-slate-400 text-sm font-medium">{title}</p>
        <h3 className="text-2xl font-bold text-premium-blue mt-1">{value}{symbol}</h3>
    </div>
);

interface DepartmentStat {
    department: string;
    _count: { id: number };
}

interface AttendanceLog {
    id: string;
    employee?: {
        firstName: string;
        lastName: string;
        department: string;
        photo?: string;
    };
    checkIn: string;
    status: string;
}

interface DashboardStats {
    notifications?: any[];
    totalEmployees?: number;
    leavePending?: number;
    recentAttendance?: AttendanceLog[];
    departments?: DepartmentStat[];
    leaveBalance?: number;
    activeGoals?: number;
    performanceScore?: string;
    nextGoal?: {
        title: string;
        deadline: string;
        progress: number;
    };
}

const Dashboard = () => {
    const { t } = useTranslation();
    const [user, setUser] = useState<User | null>(null);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) {
            const parsedUser = JSON.parse(userStr);
            setUser(parsedUser);
            fetchData(parsedUser);
        }
    }, []);

    const fetchData = async (currentUser: User) => {
        setLoading(true);
        try {
            const isManager = ['ADMIN', 'HR', 'SUPERVISOR', 'IT_ASSISTANCE'].includes(currentUser.role);
            if (isManager) {
                const [statsRes, notifyRes] = await Promise.all([
                    api.get('/analytics/stats'),
                    api.get('/notifications')
                ]);
                setStats({ ...statsRes.data, notifications: notifyRes.data.slice(0, 5) });
            } else {
                // For regular employees, we fetch personal snippets
                // For now, we'll mock or fetch minimal data
                const empId = currentUser.employeeId || currentUser.employee?.id;
                const [leaveRes, goalRes, evalRes] = await Promise.all([
                    api.get(`/leave`),
                    api.get(`/performance/goals?employeeId=${empId}`),
                    api.get(`/performance`)
                ]);

                // Calculate real stats
                const myLeave = leaveRes.data.filter((l: any) => l.employeeId === empId);
                const approvedLeaves = myLeave.filter((l: any) => l.status === 'APPROVED');
                const usedDays = approvedLeaves.reduce((sum: number, r: any) => {
                    const sd = new Date(r.startDate);
                    const ed = new Date(r.endDate);
                    const days = Math.ceil(Math.abs(ed.getTime() - sd.getTime()) / (1000 * 60 * 60 * 24)) + 1;
                    return sum + (isNaN(days) ? 0 : days);
                }, 0);

                const myEvals = evalRes.data;
                const avgScore = myEvals.length > 0
                    ? (myEvals.reduce((acc: number, curr: any) => acc + (curr.score || 0), 0) / myEvals.length).toFixed(1)
                    : '0.0';

                const activeGoals = goalRes.data.filter((g: any) => g.status !== 'COMPLETED');
                const nextGoal = activeGoals.length > 0 ? activeGoals[0] : null;

                setStats({
                    leaveBalance: 30 - usedDays,
                    activeGoals: activeGoals.length,
                    performanceScore: avgScore,
                    nextGoal: nextGoal ? {
                        title: nextGoal.title,
                        deadline: nextGoal.deadline,
                        progress: nextGoal.progress
                    } : undefined
                });
            }
        } catch (err) {
            console.error("Error fetching dashboard data:", err);
        } finally {
            setLoading(false);
        }
    };



    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 size={40} className="animate-spin text-premium-accent" />
            </div>
        );
    }

    const isAdmin = user?.role === 'ADMIN' || user?.role === 'HR';
    const isSupervisor = user?.role === 'SUPERVISOR';
    const isManagerRole = isAdmin || isSupervisor;

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-bold text-premium-blue">
                        {t('welcome')}, {user?.employee?.firstName || user?.email?.split('@')[0]}
                    </h2>
                    <p className="text-slate-500 mt-1">
                        {isAdmin ? t('adminOverview', { defaultValue: "Directeur Général • Aperçu global du système" }) : isSupervisor ? t('supervisorOverview', { defaultValue: "Superviseur • Aperçu de l'équipe" }) : t('personalPortal', { defaultValue: "Votre portail personnel DGTCP" })}
                    </p>
                </div>
                {isAdmin && (
                    <Link to="/register-employee" className="btn-primary flex items-center space-x-2">
                        <UserPlus size={18} />
                        <span>{t('registerEmployee')}</span>
                    </Link>
                )}
            </div>

            {isManagerRole ? (
                // ADMIN / HR / SUPERVISOR Dashboard
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <StatCard
                            title={t('totalEmployees')}
                            value={stats?.totalEmployees || 0}
                            icon={Users}
                            trend="up"
                            trendValue="12"
                            color="bg-blue-500"
                        />
                        <StatCard
                            title={t('attendanceRate')}
                            value="94.2"
                            symbol="%"
                            icon={CalendarClock}
                            trend="up"
                            trendValue="3"
                            color="bg-blue-400"
                        />
                        <StatCard
                            title={t('pendingLeave')}
                            value={stats?.leavePending || 0}
                            icon={Clock}
                            trend="down"
                            trendValue="8"
                            color="bg-slate-400"
                        />
                        <StatCard
                            title={t('avgScore')}
                            value="4.8"
                            symbol="/5.0"
                            icon={TrendingUp}
                            trend="up"
                            trendValue="5"
                            color="bg-premium-accent"
                        />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 premium-card p-6">
                            <h4 className="text-lg font-bold mb-6">{t('recentSystemActivity')}</h4>
                            <div className="space-y-6">
                                {stats?.notifications && stats.notifications.length > 0 ? stats.notifications.map((log: any, i: number) => (
                                    <div key={i} className="flex items-center space-x-4">
                                        <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 font-bold overflow-hidden border border-slate-200">
                                            <Bell size={20} className="text-premium-accent" />
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm font-semibold text-premium-blue">
                                                {log.message}
                                            </p>
                                            <p className="text-xs text-slate-400">
                                                {new Date(log.createdAt).toLocaleString()}
                                            </p>
                                        </div>
                                        <span className="px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-full uppercase">{t('notifications')}</span>
                                    </div>
                                )) : (
                                    <div className="text-slate-400 text-sm text-center py-6">No recent activities found.</div>
                                )}
                            </div>
                        </div>

                        <div className="premium-card p-6">
                            <h4 className="text-lg font-bold mb-6">{t('departmentDistribution')}</h4>
                            <div className="space-y-4">
                                {stats?.departments?.map((dept: DepartmentStat) => (
                                    <div key={dept.department} className="space-y-2">
                                        <div className="flex justify-between text-xs font-semibold">
                                            <span>{dept.department || 'General'}</span>
                                            <span>{stats?.totalEmployees ? Math.round((dept._count.id / stats.totalEmployees) * 100) : 0}%</span>
                                        </div>
                                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div className="h-full bg-premium-accent" style={{ width: `${stats?.totalEmployees ? (dept._count.id / stats.totalEmployees) * 100 : 0}%` }}></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                    </div>
                </>
            ) : (
                // EMPLOYEE Dashboard
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <StatCard
                            title={t('remainingLeave')}
                            value={stats?.leaveBalance ?? 0}
                            symbol={` ${t('days', { defaultValue: 'Days' })}`}
                            icon={CalendarClock}
                            color="bg-blue-400"
                        />
                        <StatCard
                            title={t('activeGoals')}
                            value={stats?.activeGoals ?? 0}
                            icon={Target}
                            color="bg-blue-500"
                        />
                        <StatCard
                            title={t('performanceScore')}
                            value={stats?.performanceScore ?? '0.0'}
                            symbol="/5.0"
                            icon={Award}
                            color="bg-premium-accent"
                        />
                        <StatCard
                            title={t('documents')}
                            value="4"
                            icon={FileText}
                            color="bg-slate-500"
                        />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="premium-card p-8 bg-premium-blue text-white relative overflow-hidden">
                            <Clock className="absolute -right-8 -bottom-8 w-48 h-48 text-white/5 rotate-12" />
                            <div className="relative z-10">
                                <h4 className="text-xl font-bold mb-2">{t('quickAttendance')}</h4>
                                <p className="text-blue-200 text-sm mb-6">{t('recordAttendance')}.</p>
                                <Link to="/attendance" className="inline-block px-6 py-3 bg-white text-premium-blue rounded-xl font-bold hover:bg-blue-50 transition-all">
                                    {t('goToAttendance')}
                                </Link>
                            </div>
                        </div>
                        <div className="premium-card p-8">
                            <h4 className="text-lg font-bold mb-4">{t('nextGoal')}</h4>
                            {stats?.nextGoal ? (
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-sm font-bold text-premium-blue">{stats.nextGoal.title}</span>
                                        <span className="text-xs text-slate-400">
                                            {new Date(stats.nextGoal.deadline).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                        </span>
                                    </div>
                                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                        <div className="h-full bg-premium-accent" style={{ width: `${stats.nextGoal.progress}%` }}></div>
                                    </div>
                                    <p className="text-[10px] text-slate-400 mt-2 font-medium">{stats.nextGoal.progress}% {t('completed')}</p>
                                </div>
                            ) : (
                                <p className="text-slate-400 text-sm italic">{t('noActiveGoals', { defaultValue: 'No active goals at the moment.' })}</p>
                            )}
                        </div>
                    </div>


                </>
            )}
        </div>
    );
};

export default Dashboard;
