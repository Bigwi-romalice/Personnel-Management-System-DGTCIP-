import { useState, useEffect } from 'react';
import api from '../services/api';
import {
    TrendingUp,
    Download,
    FileText,
    Loader2,
    Users,
    Calendar,
    BarChart3,
    Target,
    RefreshCw,
    ArrowUpRight,
    Clock,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface DepartmentStat {
    department: string;
    _count: { id: number };
}

interface MonthStat {
    month: string;
    count: number;
    avg?: number;
}

interface GoalStat {
    status: string;
    _count: { id: number };
}

interface LeaveTypeStat {
    type: string;
    _count: { id: number };
}

interface AnalyticsStats {
    totalEmployees: number;
    activeEmployees: number;
    leavePending: number;
    departments: DepartmentStat[];
    attendanceMonths: MonthStat[];
    perfMonths: MonthStat[];
    goalStatus: GoalStat[];
    leaveByType: LeaveTypeStat[];
    totalAbsences: number;
    totalLate: number;
}

const Analytics = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const [stats, setStats] = useState<AnalyticsStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [exportLoading, setExportLoading] = useState(false);

    const fetchStats = async () => {
        setLoading(true);
        try {
            const response = await api.get('/analytics/stats');
            setStats(response.data);
        } catch (err) {
            console.error('Error fetching stats:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchStats(); }, []);

    /* ── Export PDF ── */
    const handleExportPDF = () => { window.print(); };

    /* ── Export CSV ── */
    const handleExportCSV = () => {
        if (!stats) return;
        setExportLoading(true);

        const timestamp = new Date().toLocaleString(i18n.language);
        let csv = `${t('analyticsReportTitle', { defaultValue: 'DGTCP Analytics Report' })}\n`;
        csv += `${t('generatedOn', { defaultValue: 'Generated' })},${timestamp}\n\n`;

        csv += `${t('workforceSummary', { defaultValue: 'WORKFORCE SUMMARY' })}\n`;
        csv += `${t('totalEmployees')},${stats.totalEmployees}\n`;
        csv += `${t('activeEmployees')},${stats.activeEmployees}\n`;
        csv += `${t('leavePending')},${stats.leavePending}\n\n`;

        csv += `${t('departments', { defaultValue: 'DEPARTMENTS' })}\n`;
        csv += `${t('department', { defaultValue: 'Department' })},${t('count', { defaultValue: 'Count' })}\n`;
        stats.departments?.forEach((d) => { csv += `${d.department || t('unassigned', { defaultValue: 'Unassigned' })},${d._count.id}\n`; });

        csv += `\n${t('attendanceGrowthCSV', { defaultValue: 'ATTENDANCE GROWTH (Last 6 Months)' })}\n`;
        csv += `${t('month', { defaultValue: 'Month' })},${t('presentDays', { defaultValue: 'Present Days' })}\n`;
        stats.attendanceMonths?.forEach((m) => { csv += `${m.month},${m.count}\n`; });

        csv += `\n${t('performanceTrendsCSV', { defaultValue: 'PERFORMANCE TRENDS (Last 6 Months)' })}\n`;
        csv += `${t('month', { defaultValue: 'Month' })},${t('avgScore', { defaultValue: 'Avg Score' })}\n`;
        stats.perfMonths?.forEach((m) => { csv += `${m.month},${m.avg ?? 'N/A'}\n`; });

        csv += `\n${t('goalStatusCSV', { defaultValue: 'GOAL STATUS' })}\n`;
        csv += `${t('status', { defaultValue: 'Status' })},${t('count', { defaultValue: 'Count' })}\n`;
        stats.goalStatus?.forEach((g) => { csv += `${t(`goalLabel_${g.status}`, { defaultValue: g.status.replace(/_/g, ' ') })},${g._count.id}\n`; });

        csv += `\n${t('leaveByTypeCSV', { defaultValue: 'LEAVE BY TYPE' })}\n`;
        csv += `${t('type', { defaultValue: 'Type' })},${t('count', { defaultValue: 'Count' })}\n`;
        stats.leaveByType?.forEach((l) => { csv += `${t(`leaveType_${l.type}`, { defaultValue: l.type })},${l._count.id}\n`; });

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `${t('reportFilename', { defaultValue: 'DGTCP_Report' })}_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setExportLoading(false);
    };

    /* ── Chart helpers ── */
    const maxAttendance = Math.max(...(stats?.attendanceMonths?.map((m) => m.count) || [1]), 1);
    const maxPerf = 10; // score out of 10

    const goalColors: Record<string, string> = {
        NOT_STARTED: '#e2e8f0',
        IN_PROGRESS: '#3b82f6',
        COMPLETED: '#10b981'
    };
    const totalGoals = stats?.goalStatus?.reduce((s: number, g) => s + g._count.id, 0) || 1;

    const leaveColors: Record<string, string> = {
        ANNUAL: '#6366f1',
        SICK: '#f59e0b',
        UNPAID: '#ef4444',
        MATERNITY: '#ec4899'
    };
    const totalLeave = stats?.leaveByType?.reduce((s: number, l) => s + l._count.id, 0) || 1;

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400">
                <Loader2 size={48} className="animate-spin mb-4 text-premium-accent" />
                <p className="font-medium">{t('synthesizingAnalytics', { defaultValue: 'Synthesizing analytics...' })}</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500 print:p-8">
            {/* Header */}
            <div className="flex justify-between items-end print:hidden">
                <div className="print:hidden">
                    <h2 className="text-3xl font-bold text-premium-blue">{t('hrAnalytics', { defaultValue: 'HR Analytics & Reporting' })}</h2>
                    <p className="text-slate-500 mt-1">{t('analyticsSubtitle', { defaultValue: 'Data-driven decision support • DGTCP Directorate General' })}</p>
                </div>
                <div className={`flex gap-3 print:hidden ${isRtl ? 'flex-row-reverse' : ''}`}>
                    <button
                        onClick={fetchStats}
                        className="px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-500 hover:bg-slate-50 transition-all flex items-center gap-2"
                    >
                        <RefreshCw size={16} />
                        <span>{t('refresh')}</span>
                    </button>
                    <button
                        onClick={handleExportPDF}
                        className="px-5 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-500 hover:bg-slate-50 transition-all flex items-center gap-2"
                    >
                        <FileText size={16} />
                        <span>{t('exportPDF', { defaultValue: 'Export PDF' })}</span>
                    </button>
                    <button
                        onClick={handleExportCSV}
                        disabled={exportLoading}
                        className="btn-primary flex items-center gap-2"
                    >
                        <Download size={16} />
                        <span>{exportLoading ? t('generating', { defaultValue: 'Generating...' }) : t('generateReport', { defaultValue: 'Generate Report' })}</span>
                    </button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                    { label: t('totalEmployees'), value: stats?.totalEmployees || 0, icon: Users, color: 'bg-blue-50 text-blue-600', change: t('activeWorkforce', { defaultValue: 'Active workforce' }) },
                    { label: t('activeEmployees'), value: stats?.activeEmployees || 0, icon: ArrowUpRight, color: 'bg-emerald-50 text-emerald-600', change: `${Math.round(((stats?.activeEmployees || 0) / (stats?.totalEmployees || 1)) * 100)}% ${t('ofTotal', { defaultValue: 'of total' })}` },
                    {
                        label: t('totalAbsences'),
                        value: stats?.totalAbsences || 0,
                        icon: Calendar,
                        color: 'bg-rose-50 text-rose-600',
                        change: t('unexcusedAbsences', { defaultValue: 'Unexcused absences' })
                    },
                    {
                        label: t('lateArrivals'),
                        value: stats?.totalLate || 0,
                        icon: Clock,
                        color: 'bg-amber-50 text-amber-600',
                        change: t('punctualityTracking', { defaultValue: 'Punctuality tracking' })
                    },
                ].map((kpi, i) => (
                    <div key={i} className="premium-card p-6">
                        <div className="flex justify-between items-start mb-4">
                            <div className={`p-3 rounded-xl ${kpi.color}`}>
                                <kpi.icon size={20} />
                            </div>
                        </div>
                        <p className="text-3xl font-bold text-premium-blue">{kpi.value}</p>
                        <p className="font-semibold text-slate-600 text-sm mt-1">{kpi.label}</p>
                        <p className="text-[11px] text-slate-400 mt-1">{kpi.change}</p>
                    </div>
                ))}
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                {/* Attendance Growth Chart */}
                <div className="premium-card p-8">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h4 className="text-lg font-bold text-premium-blue flex items-center gap-2">
                                <Calendar size={18} className="text-premium-accent" />
                                {t('attendanceGrowth', { defaultValue: 'Attendance Growth' })}
                            </h4>
                            <p className="text-xs text-slate-400 mt-1">{t('presentDaysMonth', { defaultValue: 'Present days per month (last 6 months)' })}</p>
                        </div>
                    </div>
                    <div className="h-52 flex items-end justify-around gap-2 relative">
                        {/* Grid lines */}
                        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                            {[4, 3, 2, 1, 0].map(i => (
                                <div key={i} className="w-full border-t border-slate-100 flex-1 relative">
                                    <span className={`absolute -top-2.5 text-[9px] text-slate-300 font-bold ${isRtl ? '-right-1' : '-left-1'}`}>
                                        {Math.round((maxAttendance / 4) * i)}
                                    </span>
                                </div>
                            ))}
                        </div>
                        {stats?.attendanceMonths?.map((m, i: number) => (
                            <div key={i} className="flex flex-col items-center gap-2 flex-1 group relative">
                                <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-premium-blue text-white text-[9px] font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                                    {m.count} {t('days')}
                                </div>
                                <div
                                    className="w-full max-w-[40px] bg-premium-accent rounded-t-lg transition-all hover:bg-blue-600 cursor-pointer relative"
                                    style={{ height: `${Math.max(((m.count / maxAttendance) * 180), 4)}px` }}
                                />
                                <span className="text-[9px] font-bold text-slate-400 text-center">{m.month}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Performance Trend Chart */}
                <div className="premium-card p-8">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h4 className="text-lg font-bold text-premium-blue flex items-center gap-2">
                                <TrendingUp size={18} className="text-premium-accent" />
                                {t('performanceScores', { defaultValue: 'Performance Scores' })}
                            </h4>
                            <p className="text-xs text-slate-400 mt-1">{t('avgScoreMonth', { defaultValue: 'Average evaluation score per month' })}</p>
                        </div>
                    </div>
                    <div className="h-52 flex items-end justify-around gap-2 relative">
                        {/* Grid lines */}
                        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                            {[4, 3, 2, 1, 0].map(i => (
                                <div key={i} className="w-full border-t border-slate-100 flex-1 relative">
                                    <span className={`absolute -top-2.5 text-[9px] text-slate-300 font-bold ${isRtl ? '-right-1' : '-left-1'}`}>
                                        {((maxPerf / 4) * i).toFixed(0)}
                                    </span>
                                </div>
                            ))}
                        </div>
                        {stats?.perfMonths?.map((m, i: number) => (
                            <div key={i} className="flex flex-col items-center gap-2 flex-1 group relative">
                                <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-premium-blue text-white text-[9px] font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                                    {m.avg !== undefined && m.avg !== null ? `${m.avg}/10` : t('noData', { defaultValue: 'No data' })}
                                </div>
                                <div
                                    className={`w-full max-w-[40px] rounded-t-lg transition-all cursor-pointer ${m.avg !== undefined && m.avg !== null ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-slate-100'}`}
                                    style={{ height: `${m.avg !== undefined && m.avg !== null ? Math.max((m.avg / maxPerf) * 180, 4) : 8}px` }}
                                />
                                <span className="text-[9px] font-bold text-slate-400 text-center">{m.month}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Punctuality and Goal Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="premium-card p-8 bg-gradient-to-br from-white to-rose-50/30">
                    <h4 className="text-lg font-bold text-premium-blue mb-6 flex items-center gap-2">
                        <TrendingUp size={18} className="text-rose-500" />
                        {t('disciplinePunctuality', { defaultValue: 'Discipline & Punctuality' })}
                    </h4>
                    <div className="space-y-6">
                        <div className="p-5 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                                    <Users size={20} />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t('absenceRate', { defaultValue: 'Absence Rate' })}</p>
                                    <p className="text-xl font-bold text-premium-blue">
                                        {stats?.totalEmployees ? ((stats.totalAbsences / (stats.totalEmployees * 20)) * 100).toFixed(1) : 0}%
                                    </p>
                                </div>
                            </div>
                            <div className="h-12 w-1 border-r border-slate-100"></div>
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                                    <Clock size={20} />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t('lateArrivalRate', { defaultValue: 'Late Arrival Rate' })}</p>
                                    <p className="text-xl font-bold text-premium-blue">
                                        {stats?.totalEmployees ? ((stats.totalLate / (stats.totalEmployees * 20)) * 100).toFixed(1) : 0}%
                                    </p>
                                </div>
                            </div>
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium italic">
                            {t('rateCalculationDisc', { defaultValue: '* Rate calculated based on a 20-day working month average per employee.' })}
                        </p>
                    </div>
                </div>

                <div className="premium-card p-8">
                    <h4 className="text-lg font-bold text-premium-blue mb-6 flex items-center gap-2">
                        <Target size={18} className="text-premium-accent" />
                        {t('strategicGoalCompletion', { defaultValue: 'Strategic Goal Completion' })}
                    </h4>
                    <div className="flex items-center justify-between gap-8 h-40">
                        {stats?.goalStatus?.map((g) => {
                            const pct = Math.round((g._count.id / (totalGoals || 1)) * 100);
                            return (
                                <div key={g.status} className="flex flex-col items-center gap-3">
                                    <div className="relative w-20 h-20">
                                        <svg className="w-full h-full transform -rotate-90">
                                            <circle cx="40" cy="40" r="35" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-100" />
                                            <circle cx="40" cy="40" r="35" stroke="currentColor" strokeWidth="8" fill="transparent" strokeDasharray={220} strokeDashoffset={220 - (pct / 100) * 220} strokeLinecap="round" style={{ color: goalColors[g.status] || '#3b82f6' }} />
                                        </svg>
                                        <span className="absolute inset-0 flex items-center justify-center text-sm font-black text-premium-blue">{pct}%</span>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter text-center">{t(`goalLabel_${g.status}`, { defaultValue: g.status.replace(/_/g, ' ') })}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Department Breakdown */}
                <div className="premium-card p-8 lg:col-span-1">
                    <h4 className="text-lg font-bold text-premium-blue mb-6 flex items-center gap-2">
                        <BarChart3 size={18} className="text-premium-accent" />
                        {t('departments')}
                    </h4>
                    <div className="space-y-4">
                        {stats?.departments?.map((dept) => {
                            const pct = Math.round((dept._count.id / (stats.totalEmployees || 1)) * 100);
                            return (
                                <div key={dept.department} className="space-y-1.5">
                                    <div className="flex justify-between text-xs font-bold">
                                        <span className="text-slate-600 truncate">{dept.department || t('unassigned', { defaultValue: 'Unassigned' })}</span>
                                        <span className={`text-premium-accent ${isRtl ? 'mr-2' : 'ml-2'}`}>{dept._count.id}</span>
                                    </div>
                                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-premium-accent rounded-full transition-all duration-700"
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Goal Status Donut */}
                <div className="premium-card p-8">
                    <h4 className="text-lg font-bold text-premium-blue mb-6 flex items-center gap-2">
                        <Target size={18} className="text-premium-accent" />
                        {t('goalStatus', { defaultValue: 'Goal Status' })}
                    </h4>
                    <div className="space-y-3">
                        {stats?.goalStatus?.map((g) => {
                            const pct = Math.round((g._count.id / totalGoals) * 100);
                            const label = g.status.replace(/_/g, ' ');
                            return (
                                <div key={g.status} className="space-y-1.5">
                                    <div className="flex justify-between text-xs font-bold">
                                        <span className="text-slate-600">{t(`goalLabel_${g.status}`, { defaultValue: label })}</span>
                                        <span className="font-bold" style={{ color: goalColors[g.status] || '#94a3b8' }}>
                                            {g._count.id} ({pct}%)
                                        </span>
                                    </div>
                                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full rounded-full transition-all duration-700"
                                            style={{ width: `${pct}%`, backgroundColor: goalColors[g.status] || '#94a3b8' }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                        {(!stats?.goalStatus || stats.goalStatus.length === 0) && (
                            <p className="text-slate-400 text-sm text-center py-8">{t('noGoalsRecorded', { defaultValue: 'No goals recorded yet' })}</p>
                        )}
                    </div>
                </div>

                {/* Leave Distribution */}
                <div className="premium-card p-8">
                    <h4 className="text-lg font-bold text-premium-blue mb-6 flex items-center gap-2">
                        <Calendar size={18} className="text-premium-accent" />
                        {t('leaveDistribution', { defaultValue: 'Leave Distribution' })}
                    </h4>
                    <div className="space-y-3">
                        {stats?.leaveByType?.map((l) => {
                            const pct = Math.round((l._count.id / totalLeave) * 100);
                            return (
                                <div key={l.type} className="space-y-1.5">
                                    <div className="flex justify-between text-xs font-bold">
                                        <span className="text-slate-600">{t(`leaveType_${l.type}`, { defaultValue: l.type })}</span>
                                        <span className="font-bold" style={{ color: leaveColors[l.type] || '#94a3b8' }}>
                                            {l._count.id} ({pct}%)
                                        </span>
                                    </div>
                                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full rounded-full transition-all duration-700"
                                            style={{ width: `${pct}%`, backgroundColor: leaveColors[l.type] || '#94a3b8' }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                        {(!stats?.leaveByType || stats.leaveByType.length === 0) && (
                            <p className="text-slate-400 text-sm text-center py-8">{t('noLeaveRequestsRecord', { defaultValue: 'No leave requests yet' })}</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Print-only Summary */}
            <div className="hidden print:block mt-8 border-t pt-8 space-y-10">
                <div className="flex justify-between items-center border-b pb-4">
                    <h1 className="text-2xl font-bold text-slate-900">{t('analyticsReportTitle', { defaultValue: 'DGTCP Analytics Report' })}</h1>
                    <p className="text-xs text-slate-500">{t('reportGeneratedOn', { defaultValue: 'Report generated on' })} {new Date().toLocaleString(i18n.language)}</p>
                </div>

                <div className="space-y-4">
                    <h3 className="text-lg font-bold border-l-4 border-premium-accent pl-2">{t('workforceSummary', { defaultValue: 'Workforce Summary' })}</h3>
                    <table className="w-full border-collapse text-sm text-left">
                        <thead>
                            <tr className="bg-slate-50">
                                <th className="p-3 border font-bold text-slate-700">{t('metric', { defaultValue: 'Metric' })}</th>
                                <th className="p-3 border font-bold text-slate-700">{t('value', { defaultValue: 'Value' })}</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr><td className="p-3 border">{t('totalEmployees')}</td><td className="p-3 border font-bold">{stats?.totalEmployees}</td></tr>
                            <tr><td className="p-3 border">{t('activeEmployees')}</td><td className="p-3 border font-bold text-emerald-600">{stats?.activeEmployees}</td></tr>
                            <tr><td className="p-3 border">{t('leavePending')}</td><td className="p-3 border font-bold text-amber-600">{stats?.leavePending}</td></tr>
                            <tr><td className="p-3 border">{t('totalAbsences')}</td><td className="p-3 border font-bold text-rose-600">{stats?.totalAbsences}</td></tr>
                        </tbody>
                    </table>
                </div>

                <div className="grid grid-cols-2 gap-8">
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold border-l-4 border-premium-accent pl-2">{t('departments')}</h3>
                        <table className="w-full border-collapse text-xs text-left">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-2 border">{t('department')}</th>
                                    <th className="p-2 border">{t('count')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats?.departments?.map((d, i) => (
                                    <tr key={i}>
                                        <td className="p-2 border">{d.department || t('unassigned')}</td>
                                        <td className="p-2 border font-bold">{d._count.id}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-lg font-bold border-l-4 border-premium-accent pl-2">{t('goalStatus')}</h3>
                        <table className="w-full border-collapse text-xs text-left">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-2 border">{t('status')}</th>
                                    <th className="p-2 border">{t('count')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats?.goalStatus?.map((g, i) => (
                                    <tr key={i}>
                                        <td className="p-2 border">{t(`goalStatus_${g.status}`, { defaultValue: g.status.replace(/_/g, ' ') })}</td>
                                        <td className="p-2 border font-bold">{g._count.id}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="text-lg font-bold border-l-4 border-premium-accent pl-2">{t('performanceTrends', { defaultValue: 'Performance Trends' })}</h3>
                    <table className="w-full border-collapse text-xs text-left">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="p-2 border">{t('month')}</th>
                                <th className="p-2 border">{t('avgScore')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {stats?.perfMonths?.map((m, i) => (
                                <tr key={i}>
                                    <td className="p-2 border">{m.month}</td>
                                    <td className="p-2 border font-bold">{m.avg || 'N/A'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-4">
                    <h3 className="text-lg font-bold border-l-4 border-premium-accent pl-2">{t('attendanceGrowth')}</h3>
                    <table className="w-full border-collapse text-xs text-left">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="p-2 border">{t('month')}</th>
                                <th className="p-2 border">{t('presentDays')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {stats?.attendanceMonths?.map((m, i) => (
                                <tr key={i}>
                                    <td className="p-2 border">{m.month}</td>
                                    <td className="p-2 border font-bold">{m.count}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-4">
                    <h3 className="text-lg font-bold border-l-4 border-premium-accent pl-2">{t('leaveDistribution', { defaultValue: 'Leave Distribution' })}</h3>
                    <table className="w-full border-collapse text-xs text-left">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="p-2 border">{t('type')}</th>
                                <th className="p-2 border">{t('count')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {stats?.leaveByType?.map((l, i) => (
                                <tr key={i}>
                                    <td className="p-2 border">{t(`leaveType_${l.type}`, { defaultValue: l.type })}</td>
                                    <td className="p-2 border font-bold">{l._count.id}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="pt-8 border-t text-center">
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">{t('bySystem', { defaultValue: 'DGTCP Personnel Management System' })}</p>
                    <p className="text-[10px] text-slate-300 mt-1">Republic of Chad • Directorate General of the Treasury</p>
                </div>
            </div>
        </div>
    );
};

export default Analytics;
