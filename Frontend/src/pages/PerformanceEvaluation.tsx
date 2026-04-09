import { useState, useEffect } from 'react';
import axios from 'axios';
import api, { API_BASE_URL } from '../services/api';
import {
    TrendingUp,
    Target,
    Award,
    Plus,
    Star,
    FileBarChart,
    Calendar,
    AlertCircle,
    Loader2,
    Trash2,
    Edit,
    X,
    ClipboardCheck,
    BarChart2,
    Zap,
    ChevronRight,
    Search,
    Save
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
// Interfaces
interface Metric {
    name: string;
    value: number;
    weight: number;
}

interface Evaluation {
    id: string;
    employee: {
        firstName: string;
        lastName: string;
        coordination?: string;
        photo?: string;
    };
    score: number;
    status: string;
    periodEnd: string;
    metrics: Metric[];
    feedback: string;
}

interface Goal {
    id: string;
    title: string;
    description: string;
    deadline: string;
    status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
    progress: number;
    employeeId: string;
    employee?: {
        firstName: string;
        lastName: string;
        photo?: string;
    };
    comment?: string;
}

interface Employee {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    coordination: string;
    photo?: string;
    user?: {
        role: string;
    };
}

const EvaluationPage = () => {
    const { t } = useTranslation();
    const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
    const [goals, setGoals] = useState<Goal[]>([]);
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    const isManager = ['ADMIN', 'HR', 'SUPERVISOR'].includes(user?.role);

    const [activeTab, setActiveTab] = useState(isManager ? 'EVALUATIONS' : 'GOALS');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
    const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);
    const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
    const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
    const [newProgress, setNewProgress] = useState(0);
    const [newComment, setNewComment] = useState('');
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // user already extracted above

    // New Goal Form State
    const [newGoal, setNewGoal] = useState({
        title: '',
        description: '',
        deadline: '',
        employeeId: ''
    });

    // New Evaluation Form State
    const [newEval, setNewEval] = useState({
        employeeId: '',
        periodStart: '',
        periodEnd: '',
        feedback: '',
        metrics: [
            { name: 'Technical Proficiency', value: 3, weight: 1 },
            { name: 'Discipline & Punctuality', value: 3, weight: 1 },
            { name: 'Professional Initiative', value: 3, weight: 1 },
            { name: 'Team Collaboration', value: 3, weight: 1 }
        ]
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const isManager = ['ADMIN', 'HR', 'SUPERVISOR', 'IT_ASSISTANCE'].includes(user?.role);

            const [evalRes, goalRes] = await Promise.all([
                api.get('/performance'),
                api.get('/performance/goals')
            ]);

            setEvaluations(evalRes.data);
            setGoals(goalRes.data);

            if (isManager) {
                const empRes = await api.get('/employees');
                setEmployees(empRes.data);
            }

            setError(null);
        } catch (err: unknown) {
            console.error("Error fetching data:", err);
            setError('Failed to load performance data. Please check connection.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleCreateGoal = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await api.post('/performance/goal', newGoal);
            setIsGoalModalOpen(false);
            fetchData();
            setNewGoal({ title: '', description: '', deadline: '', employeeId: '' });
        } catch (err) {
            let errorMsg = "Failed to create goal";
            if (axios.isAxiosError(err)) {
                errorMsg = err.response?.data?.message || errorMsg;
            }
            alert(errorMsg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCreateEval = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        const totalScore = parseFloat(
            (newEval.metrics.reduce((acc, curr) => acc + curr.value, 0) / newEval.metrics.length).toFixed(1)
        );

        try {
            await api.post('/performance/evaluate', {
                ...newEval,
                evaluatorId: user?.id,
                score: totalScore
            });
            setIsEvalModalOpen(false);
            fetchData();
            setNewEval({
                employeeId: '',
                periodStart: '',
                periodEnd: '',
                feedback: '',
                metrics: [
                    { name: 'Technical Proficiency', value: 3, weight: 1 },
                    { name: 'Discipline & Punctuality', value: 3, weight: 1 },
                    { name: 'Professional Initiative', value: 3, weight: 1 },
                    { name: 'Team Collaboration', value: 3, weight: 1 }
                ]
            });
        } catch (err) {
            let errorMsg = "Failed to create evaluation";
            if (axios.isAxiosError(err)) {
                errorMsg = err.response?.data?.message || errorMsg;
            }
            alert(errorMsg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const openProgressModal = (goal: Goal) => {
        setSelectedGoal(goal);
        setNewProgress(goal.progress);
        setNewComment(goal.comment || '');
        setIsProgressModalOpen(true);
    };

    const handleUpdateProgress = async () => {
        if (!selectedGoal) return;
        setIsSubmitting(true);
        try {
            const status = newProgress === 100 ? 'COMPLETED' : newProgress > 0 ? 'IN_PROGRESS' : 'NOT_STARTED';
            await api.put(`/performance/goal/${selectedGoal.id}`, { progress: newProgress, status, comment: newComment });
            setIsProgressModalOpen(false);
            fetchData();
        } catch {
            alert("Update failed");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteGoal = async (id: string) => {
        if (confirm("Delete this goal?")) {
            try {
                await api.delete(`/performance/goal/${id}`);
                fetchData();
            } catch {
                alert("Delete failed");
            }
        }
    };

    const updateMetric = (index: number, val: number) => {
        const updatedMetrics = [...newEval.metrics];
        updatedMetrics[index].value = val;
        setNewEval({ ...newEval, metrics: updatedMetrics });
    };

    // Derived Stats
    const averageScore = evaluations.length > 0
        ? (evaluations.reduce((acc, curr) => acc + (curr.score || 0), 0) / evaluations.length).toFixed(1)
        : '0.0';

    const goalsCompleted = goals.filter(g => g.status === 'COMPLETED').length;
    const goalsTotal = goals.length;
    const goalsPercentage = goalsTotal > 0 ? Math.round((goalsCompleted / goalsTotal) * 100) : 0;

    const filteredEvaluations = evaluations.filter(ev =>
        (ev.employee?.firstName + ' ' + ev.employee?.lastName).toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredGoals = goals.filter(g =>
        g.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (g.employee?.firstName + ' ' + g.employee?.lastName).toLowerCase().includes(searchTerm.toLowerCase())
    );

    const availableEmployees = employees.filter(emp => {
        const empRole = emp.user?.role || 'STAFF';

        if (user?.role === 'SUPERVISOR') {
            // Supervisors evaluate non-managers in their coordination
            // If the supervisor hasn't been assigned a coordination yet, let them see non-managers to avoid a blocked state
            const sameCoordination = !user.employee?.coordination || emp.coordination === user.employee?.coordination;
            return sameCoordination && !['ADMIN', 'HR', 'SUPERVISOR'].includes(empRole) && emp.id !== user.employee?.id;
        }

        if (user?.role === 'ADMIN') {
            // Admin evaluates SUPERVISORs (as per request) - but also allow evaluating others if needed?
            // "the one of supervisor will be done by the Admin"
            // To be safe, let Admin see SUPERVISORs and anyone else except themselves.
            return emp.id !== user.employee?.id;
        }

        if (user?.role === 'HR') {
            // HR usually acts as a system observer or can evaluate anyone
            return emp.id !== user.employee?.id;
        }

        return false;
    });

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20 transition-colors duration-300">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-premium-blue dark:text-white flex items-center gap-3">
                        <TrendingUp className="text-premium-accent" size={32} />
                        {isManager ? t('performanceManagement', { defaultValue: 'Performance Management' }) : t('myPerformance', { defaultValue: 'My Performance & Goals' })}
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                        {isManager ? t('performanceSubtitle', { defaultValue: 'Competency framework and periodic assessments • DGTCP' }) : t('myPerformanceSubtitle', { defaultValue: 'Track your professional growth and objectives • DGTCP' })}
                    </p>
                </div>
                <div className="flex gap-3 w-full md:w-auto">
                    {(['HR', 'ADMIN', 'SUPERVISOR'].includes(user?.role)) && (
                        <>
                            <button
                                onClick={() => setIsGoalModalOpen(true)}
                                className="flex-1 md:flex-none btn-secondary flex items-center justify-center space-x-2 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 hover:dark:bg-slate-700"
                            >
                                <Target size={18} />
                                <span>{t('addGoal', { defaultValue: 'Add Goal' })}</span>
                            </button>
                            <button
                                onClick={() => setIsEvalModalOpen(true)}
                                className="flex-1 md:flex-none btn-primary flex items-center justify-center space-x-2 shadow-lg shadow-premium-accent/20"
                            >
                                <Plus size={18} />
                                <span>{t('newEvaluation', { defaultValue: 'New Evaluation' })}</span>
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Stats Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="premium-card p-6 border-l-4 border-l-premium-accent">
                    <div className="flex justify-between items-center mb-4">
                        <div className="p-2 bg-premium-accent/10 rounded-lg text-premium-accent">
                            <Star size={20} />
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Global Avg</span>
                    </div>
                    <div className="flex items-end gap-2">
                        <h4 className="text-3xl font-black text-premium-blue dark:text-white">{averageScore}</h4>
                        <span className="text-sm font-bold text-slate-400 mb-1">/ 5.0</span>
                    </div>
                    <div className="mt-4 flex gap-1">
                        {[1, 2, 3, 4, 5].map(v => (
                            <div key={v} className={`h-1.5 flex-1 rounded-full ${v <= parseFloat(averageScore) ? 'bg-premium-accent' : 'bg-slate-100 dark:bg-slate-800'}`} />
                        ))}
                    </div>
                </div>

                <div className="premium-card p-6 border-l-4 border-l-blue-400">
                    <div className="flex justify-between items-center mb-4">
                        <div className="p-2 bg-blue-400/10 rounded-lg text-blue-400">
                            <Award size={20} />
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Completed</span>
                    </div>
                    <div className="flex items-end gap-2">
                        <h4 className="text-3xl font-black text-premium-blue dark:text-white">{goalsCompleted}</h4>
                        <span className="text-sm font-bold text-slate-400 mb-1">Goals reached</span>
                    </div>
                    <div className="mt-4 w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div className="bg-blue-400 h-full rounded-full" style={{ width: `${goalsPercentage}%` }} />
                    </div>
                </div>

                <div className="premium-card p-6 border-l-4 border-l-blue-500">
                    <div className="flex justify-between items-center mb-4">
                        <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500">
                            <Target size={20} />
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">In Progress</span>
                    </div>
                    <div className="flex items-end gap-2">
                        <h4 className="text-3xl font-black text-premium-blue dark:text-white">{goalsTotal - goalsCompleted}</h4>
                        <span className="text-sm font-bold text-slate-400 mb-1">Active targets</span>
                    </div>
                    <p className="mt-4 text-[10px] font-bold text-slate-400">TRACKING {goalsTotal} TOTAL MILESTONES</p>
                </div>

                <div className="premium-card p-6 border-l-4 border-l-blue-200">
                    <div className="flex justify-between items-center mb-4">
                        <div className="p-2 bg-blue-200/20 rounded-lg text-blue-400">
                            <ClipboardCheck size={20} />
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Reviews</span>
                    </div>
                    <div className="flex items-end gap-2">
                        <h4 className="text-3xl font-black text-premium-blue dark:text-white">{evaluations.length}</h4>
                        <span className="text-sm font-bold text-slate-400 mb-1">Assessments Done</span>
                    </div>
                    <p className="mt-4 text-[10px] font-bold text-slate-400 uppercase">Quarterly Review cycle active</p>
                </div>
            </div>

            {/* Navigation & Search */}
            <div className="flex flex-col lg:flex-row justify-between items-center gap-6 border-b border-slate-100 dark:border-slate-800 pb-2">
                <div className="flex space-x-8">
                    {[
                        { id: 'EVALUATIONS', label: t('evaluations'), icon: ClipboardCheck },
                        { id: 'GOALS', label: isManager ? t('strategicGoals', { defaultValue: 'Strategic Goals' }) : t('myGoals', { defaultValue: 'My Goals' }), icon: Target },
                        { id: 'ANALYTICS', label: t('growthTrends', { defaultValue: 'Growth & Trends' }), icon: BarChart2 }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`pb-4 px-2 text-sm font-bold tracking-wider transition-all relative flex items-center gap-2 ${activeTab === tab.id ? 'text-premium-accent' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                                }`}
                        >
                            <tab.icon size={16} />
                            {tab.label}
                            {activeTab === tab.id && (
                                <div className="absolute bottom-0 left-0 right-0 h-1 bg-premium-accent rounded-t-full" />
                            )}
                        </button>
                    ))}
                </div>

                <div className="relative w-full lg:w-96 mb-2">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                        type="text"
                        placeholder="Search by personnel or objective..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm focus:ring-2 focus:ring-premium-accent/20 dark:text-white transition-all"
                    />
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="animate-spin text-premium-accent" size={48} />
                </div>
            ) : error ? (
                <div className="p-6 bg-rose-50 dark:bg-rose-900/10 text-rose-600 dark:text-rose-400 rounded-2xl border border-rose-100 dark:border-rose-900/30 flex items-center gap-3">
                    <AlertCircle />
                    {error}
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    <div className="lg:col-span-3 space-y-6">
                        {/* Evaluations List */}
                        {activeTab === 'EVALUATIONS' && (
                            <div className="space-y-4">
                                {filteredEvaluations.map((ev) => (
                                    <div key={ev.id} className="premium-card p-6 hover:shadow-xl hover:scale-[1.01] transition-all group overflow-hidden relative">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-premium-accent/5 rounded-bl-full -mr-16 -mt-16 group-hover:bg-premium-accent/10 transition-colors"></div>

                                        <div className="flex justify-between items-start relative z-10">
                                            <div className="flex items-center gap-4">
                                                <div className="w-14 h-14 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 rounded-2xl flex items-center justify-center font-black text-premium-blue dark:text-slate-200 text-xl shadow-inner border border-white dark:border-slate-600 overflow-hidden">
                                                    {ev.employee?.photo ? (
                                                        <img src={`${API_BASE_URL}${ev.employee.photo}`} alt="Profile" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <span>{ev.employee?.firstName.charAt(0)}{ev.employee?.lastName.charAt(0)}</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-premium-blue dark:text-white text-lg">
                                                        {ev.employee?.firstName} {ev.employee?.lastName}
                                                    </h4>
                                                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-400 font-medium">
                                                        <span className="flex items-center gap-1">
                                                            <Calendar size={12} />
                                                            {new Date(ev.periodEnd).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                                                        </span>
                                                        <div className="w-1 h-1 bg-slate-300 dark:bg-slate-700 rounded-full" />
                                                        <span className="font-bold text-premium-accent">FINAL ASSESSMENT</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-3xl font-black text-premium-blue dark:text-white bg-premium-accent/5 dark:bg-slate-800 px-4 py-2 rounded-2xl border border-premium-accent/20">
                                                    {ev.score.toFixed(1)}
                                                </div>
                                                <p className="text-[10px] font-black text-slate-400 uppercase mt-2 tracking-widest">Personnel Score</p>
                                            </div>
                                        </div>

                                        {ev.feedback && (
                                            <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700/50 text-sm text-slate-600 dark:text-slate-400 italic flex gap-3">
                                                <div className="w-1 bg-premium-accent rounded-full opacity-30"></div>
                                                "{ev.feedback}"
                                            </div>
                                        )}

                                        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                                            {ev.metrics?.map((m: Metric, idx) => (
                                                <div key={idx} className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-3 rounded-2xl shadow-sm">
                                                    <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase leading-tight mb-2 tracking-tight">{m.name}</p>
                                                    <div className="flex gap-1">
                                                        {[1, 2, 3, 4, 5].map((v) => (
                                                            <div
                                                                key={v}
                                                                className={`h-1.5 flex-1 rounded-full ${v <= m.value ? 'bg-premium-accent shadow-[0_0_8px_rgba(59,130,246,0.3)]' : 'bg-slate-100 dark:bg-slate-700'}`}
                                                            />
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                                {filteredEvaluations.length === 0 && (
                                    <div className="premium-card p-20 text-center text-slate-400 dark:bg-slate-900/50">
                                        <ClipboardCheck size={48} className="mx-auto mb-4 opacity-20" />
                                        <p className="font-bold">No evaluations match your search.</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Goals List */}
                        {activeTab === 'GOALS' && (
                            <div className="space-y-4">
                                {filteredGoals.map((goal) => (
                                    <div key={goal.id} className="premium-card p-6 flex flex-col md:flex-row justify-between items-start md:items-center group hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-all border border-transparent hover:border-slate-100 dark:hover:border-slate-700">
                                        <div className="flex items-start md:items-center gap-6 flex-1 w-full">
                                            <div className={`p-4 rounded-2xl shrink-0 ${goal.status === 'COMPLETED' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'bg-premium-accent/10 dark:bg-blue-900/20 text-premium-accent shadow-lg shadow-blue-500/10'}`}>
                                                <Target size={28} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-bold text-premium-blue dark:text-white text-xl truncate">{goal.title}</h4>
                                                <div className="flex flex-wrap items-center gap-3 mt-1.5">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400 text-[8px] font-bold overflow-hidden border border-slate-200 dark:border-slate-600">
                                                            {goal.employee?.photo ? (
                                                                <img src={`${API_BASE_URL}${goal.employee.photo}`} alt="Profile" className="w-full h-full object-cover" />
                                                            ) : (
                                                                <span>{goal.employee?.firstName?.[0]}{goal.employee?.lastName?.[0]}</span>
                                                            )}
                                                        </div>
                                                        <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                                            {goal.employee?.firstName} {goal.employee?.lastName}
                                                        </span>
                                                    </div>
                                                    <div className="w-1 h-1 bg-slate-300 dark:bg-slate-700 rounded-full" />
                                                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                                        <Calendar size={12} />
                                                        Deadline: {new Date(goal.deadline).toLocaleDateString()}
                                                    </span>
                                                    <div className="w-1 h-1 bg-slate-300 dark:bg-slate-700 rounded-full" />
                                                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-lg uppercase tracking-widest ${goal.status === 'COMPLETED' ? 'text-white bg-blue-600' : 'text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-900/30'}`}>
                                                        {goal.status.replace('_', ' ')}
                                                    </span>
                                                </div>
                                                {goal.comment && (
                                                    <div className="mt-3 text-xs text-slate-500 dark:text-slate-400 italic flex items-start gap-2 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50">
                                                        <div className="w-1 bg-premium-accent rounded-full self-stretch opacity-50" />
                                                        <p>"{goal.comment}"</p>
                                                    </div>
                                                )}
                                                <div className="mt-5 flex items-center gap-4">
                                                    <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-full h-2 shadow-inner overflow-hidden">
                                                        <div className="bg-gradient-to-r from-premium-blue to-premium-accent h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(37,99,235,0.4)]" style={{ width: `${goal.progress}%` }} />
                                                    </div>
                                                    <span className="text-sm font-black text-premium-blue dark:text-slate-200">{goal.progress}%</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="mt-4 md:mt-0 md:ml-8 flex md:flex-col gap-2 w-full md:w-auto">
                                            {(isManager || goal.employeeId === user?.employee?.id) && (
                                                <button onClick={() => openProgressModal(goal)} className="flex-1 md:flex-none p-3 bg-white dark:bg-slate-800 hover:bg-premium-accent hover:text-white dark:hover:bg-premium-accent rounded-xl text-slate-400 transition-all border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-center">
                                                    <Edit size={18} />
                                                </button>
                                            )}
                                            {isManager && (
                                                <button onClick={() => handleDeleteGoal(goal.id)} className="flex-1 md:flex-none p-3 bg-white dark:bg-slate-800 hover:bg-rose-500 hover:text-white dark:hover:bg-rose-500 rounded-xl text-slate-400 transition-all border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-center">
                                                    <Trash2 size={18} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {filteredGoals.length === 0 && (
                                    <div className="premium-card p-20 text-center text-slate-400 dark:bg-slate-900/50">
                                        <Target size={48} className="mx-auto mb-4 opacity-20" />
                                        <p className="font-bold">No active milestones found.</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'ANALYTICS' && (
                            <div className="premium-card p-20 text-center animate-in zoom-in duration-300">
                                <BarChart2 size={64} className="mx-auto text-premium-accent mb-6 opacity-20" />
                                <h4 className="text-xl font-bold text-premium-blue dark:text-white mb-2">Advanced Insights Coming Soon</h4>
                                <p className="text-slate-400 max-w-sm mx-auto">We're building a comprehensive predictive performance dashboard to identify high-potential talent across DGTCP.</p>
                            </div>
                        )}
                    </div>

                    {/* Right Column Notifications & Quick Stats */}
                    <div className="lg:col-span-1 space-y-6">
                        <div className="premium-card p-6 space-y-6 bg-white dark:bg-slate-900 border-2 border-slate-50 dark:border-slate-800 shadow-sm sticky top-24">
                            <h4 className="font-bold text-premium-blue dark:text-white flex items-center gap-2">
                                <Zap className="text-premium-accent" size={18} />
                                High Performers
                            </h4>
                            <div className="space-y-4">
                                {evaluations
                                    .filter(e => {
                                        const isHigh = e.score >= 4;
                                        if (!isHigh) return false;
                                        if (user?.role === 'SUPERVISOR') {
                                            return e.employee?.coordination === user.employee?.coordination;
                                        }
                                        return true;
                                    })
                                    .slice(0, 5)
                                    .map((ev, i) => (
                                        <div key={i} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700 transition-transform hover:-translate-y-1 cursor-default">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-xl bg-premium-accent text-white flex items-center justify-center text-xs font-black shadow-lg shadow-blue-500/20 overflow-hidden">
                                                    {ev.employee?.photo ? (
                                                        <img src={`${API_BASE_URL}${ev.employee.photo}`} alt="Profile" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <span>{ev.employee?.firstName.charAt(0)}</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold text-premium-blue dark:text-slate-200">{ev.employee?.firstName} {ev.employee?.lastName}</p>
                                                    <div className="flex items-center gap-1">
                                                        <Star size={8} className="text-premium-accent fill-current" />
                                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">SCORE: {ev.score.toFixed(1)}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <ChevronRight size={14} className="text-slate-300" />
                                        </div>
                                    ))}
                                {evaluations.filter(e => e.score >= 4).length === 0 && (
                                    <p className="text-[10px] text-slate-400 italic text-center py-4">Comparative data pending...</p>
                                )}
                            </div>

                            <button className="w-full py-3 bg-slate-100 dark:bg-slate-800 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">
                                View Full Ranking
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* PROGRESS UPDATE MODAL */}
            {isProgressModalOpen && selectedGoal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[110] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden animate-in zoom-in duration-300">
                        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-premium-blue dark:text-white">Update Milestone</h3>
                            <button onClick={() => setIsProgressModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="p-6 space-y-6">
                            <div className="text-center">
                                <p className="text-sm text-slate-500 mb-1">Impact reporting for:</p>
                                <h4 className="font-bold text-premium-blue dark:text-white">{selectedGoal.title}</h4>
                            </div>

                            <div className="space-y-4 pt-4">
                                <div className="flex justify-between items-end">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Completion progress</label>
                                    <span className="text-2xl font-black text-premium-accent">{newProgress}%</span>
                                </div>
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={newProgress}
                                    onChange={e => setNewProgress(parseInt(e.target.value))}
                                    className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-premium-accent"
                                />
                                <div className="flex justify-between text-[10px] font-bold text-slate-400">
                                    <span>START</span>
                                    <span>HALF-WAY</span>
                                    <span>COMPLETE</span>
                                </div>
                                <div className="space-y-1.5 pt-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Progress Comment</label>
                                    <textarea
                                        rows={3}
                                        value={newComment}
                                        onChange={e => setNewComment(e.target.value)}
                                        placeholder="Add notes about your progress or blockers..."
                                        className="w-full bg-slate-50 dark:bg-slate-800 border bg-transparent border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm font-medium outline-none focus:border-premium-accent dark:focus:border-premium-accent transition-all resize-none dark:text-white"
                                    />
                                </div>
                            </div>

                            <button
                                onClick={handleUpdateProgress}
                                disabled={isSubmitting}
                                className="w-full py-4 bg-premium-accent text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                Synchronize Updates
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* NEW GOAL MODAL */}
            {isGoalModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in slide-in-from-bottom-8 duration-300 border border-slate-100 dark:border-slate-800">
                        <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30">
                            <div>
                                <h3 className="text-2xl font-black text-premium-blue dark:text-white">New Strategic Goal</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Define a new milestone for an employee</p>
                            </div>
                            <button onClick={() => setIsGoalModalOpen(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-all text-slate-400">
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleCreateGoal} className="p-8 space-y-6">
                            <div className="grid grid-cols-1 gap-6">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Assign to Employee</label>
                                    <select
                                        className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-2 border-slate-50 dark:border-slate-800 rounded-2xl px-4 text-sm font-bold outline-none focus:border-premium-accent dark:focus:border-premium-accent transition-all appearance-none dark:text-white"
                                        value={newGoal.employeeId}
                                        onChange={e => setNewGoal({ ...newGoal, employeeId: e.target.value })}
                                        required
                                    >
                                        {availableEmployees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName} ({e.user?.role || 'STAFF'} - {e.coordination})</option>)}
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Goal Title</label>
                                    <input
                                        type="text"
                                        className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-2 border-slate-50 dark:border-slate-800 rounded-2xl px-4 text-sm font-bold outline-none focus:border-premium-accent dark:focus:border-premium-accent transition-all dark:text-white"
                                        placeholder="e.g. Optimize department expenditures"
                                        value={newGoal.title}
                                        onChange={e => setNewGoal({ ...newGoal, title: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Target Deadline</label>
                                    <input
                                        type="date"
                                        className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-2 border-slate-50 dark:border-slate-800 rounded-2xl px-4 text-sm font-bold outline-none focus:border-premium-accent dark:focus:border-premium-accent transition-all dark:text-white"
                                        value={newGoal.deadline}
                                        onChange={e => setNewGoal({ ...newGoal, deadline: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Brief Description</label>
                                    <textarea
                                        rows={3}
                                        className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-50 dark:border-slate-800 rounded-2xl p-4 text-sm font-bold outline-none focus:border-premium-accent dark:focus:border-premium-accent transition-all resize-none dark:text-white"
                                        placeholder="What does success look like for this goal?"
                                        value={newGoal.description}
                                        onChange={e => setNewGoal({ ...newGoal, description: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="pt-4 flex gap-4">
                                <button type="button" onClick={() => setIsGoalModalOpen(false)} className="flex-1 h-14 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-black rounded-2xl uppercase tracking-widest text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition-all border border-slate-100 dark:border-slate-700">Cancel</button>
                                <button disabled={isSubmitting} type="submit" className="flex-1 h-14 bg-premium-accent text-white font-black rounded-2xl uppercase tracking-widest text-xs shadow-xl shadow-premium-accent/30 hover:shadow-premium-accent/40 active:scale-95 transition-all">
                                    {isSubmitting ? <Loader2 className="animate-spin mx-auto" /> : 'Create Goal'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* NEW EVALUATION MODAL */}
            {isEvalModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in duration-300 border border-slate-100 dark:border-slate-800">
                        <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30">
                            <div>
                                <h3 className="text-2xl font-black text-premium-blue dark:text-white">Performance Evaluation</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Record competency scores and feedback</p>
                            </div>
                            <button onClick={() => setIsEvalModalOpen(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-all text-slate-400">
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleCreateEval} className="p-8 space-y-8 overflow-y-auto max-h-[75vh] custom-scrollbar">
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-1.5 col-span-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 text-premium-accent">Select Employee</label>
                                    <select
                                        className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-2 border-slate-50 dark:border-slate-800 rounded-2xl px-4 text-sm font-bold outline-none focus:border-premium-accent dark:focus:border-premium-accent transition-all appearance-none dark:text-white"
                                        value={newEval.employeeId}
                                        onChange={e => setNewEval({ ...newEval, employeeId: e.target.value })}
                                        required
                                    >
                                        <option value="">Choose Personnel...</option>
                                        {availableEmployees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName} ({e.user?.role || 'STAFF'} - {e.coordination})</option>)}
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Assessment Start</label>
                                    <input
                                        type="date"
                                        className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-2 border-slate-50 dark:border-slate-800 rounded-2xl px-4 text-sm font-bold outline-none focus:border-premium-accent dark:focus:border-premium-accent transition-all dark:text-white"
                                        value={newEval.periodStart}
                                        onChange={e => setNewEval({ ...newEval, periodStart: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Assessment End</label>
                                    <input
                                        type="date"
                                        className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-2 border-slate-50 dark:border-slate-800 rounded-2xl px-4 text-sm font-bold outline-none focus:border-premium-accent dark:focus:border-premium-accent transition-all dark:text-white"
                                        value={newEval.periodEnd}
                                        onChange={e => setNewEval({ ...newEval, periodEnd: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-6">
                                <h5 className="text-xs font-black text-premium-blue dark:text-slate-200 uppercase tracking-widest flex items-center gap-2">
                                    <FileBarChart size={16} className="text-premium-accent" /> Competency Ratings
                                </h5>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {newEval.metrics.map((m, i) => (
                                        <div key={i} className="space-y-3 p-4 bg-slate-50/50 dark:bg-slate-800/20 rounded-2xl border border-slate-100 dark:border-slate-800">
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{m.name}</span>
                                                <span className="px-2 py-0.5 bg-premium-accent/10 text-premium-accent text-[10px] font-black rounded-lg">{m.value}/5</span>
                                            </div>
                                            <div className="flex gap-2">
                                                {[1, 2, 3, 4, 5].map(v => (
                                                    <button
                                                        key={v}
                                                        type="button"
                                                        onClick={() => updateMetric(i, v)}
                                                        className={`h-2 flex-1 rounded-full transition-all ${v <= m.value ? 'bg-premium-accent shadow-[0_0_8px_rgba(59,130,246,0.3)]' : 'bg-slate-100 dark:bg-slate-800'}`}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Professional Feedback</label>
                                <textarea
                                    rows={4}
                                    className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-50 dark:border-slate-800 rounded-2xl p-4 text-sm font-bold outline-none focus:border-premium-accent dark:focus:border-premium-accent transition-all resize-none dark:text-white"
                                    placeholder="Provide detailed feedback on performance during this period..."
                                    value={newEval.feedback}
                                    onChange={e => setNewEval({ ...newEval, feedback: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="pt-4 flex gap-4 sticky bottom-0 bg-white dark:bg-slate-900 pb-2">
                                <button type="button" onClick={() => setIsEvalModalOpen(false)} className="flex-1 h-14 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-black rounded-2xl uppercase tracking-widest text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition-all border border-slate-100 dark:border-slate-700">Cancel</button>
                                <button disabled={isSubmitting} type="submit" className="flex-1 h-14 bg-premium-accent text-white font-black rounded-2xl uppercase tracking-widest text-xs shadow-xl shadow-premium-accent/30 hover:shadow-premium-accent/40 active:scale-95 transition-all">
                                    {isSubmitting ? <Loader2 className="animate-spin mx-auto" /> : 'Finalize Assessment'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EvaluationPage;
