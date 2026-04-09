import { useState, useEffect } from 'react';

import api from '../services/api';
import {
    MessageSquare,
    CheckSquare,
    Share2,
    Users,
    Send,
    Plus,
    Loader2,
    UserCircle
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import EmployeeDetailModal, { type Employee } from '../components/EmployeeDetailModal';
import { API_BASE_URL } from '../services/api';

interface Task {
    id: string;
    title: string;
    department: string;
    priority: 'LOW' | 'MEDIUM' | 'HIGH';
    status: 'PENDING' | 'COMPLETED';
}

interface Message {
    id: string;
    userId: string;
    content: string;
    createdAt: string;
    user?: {
        fullName: string;
        role: string;
        email: string;
        employee?: Employee;
    };
}

const Coordination = () => {
    const { user: authUser } = useAuth();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [newMessage, setNewMessage] = useState('');
    const [isCreatingTask, setIsCreatingTask] = useState(false);
    const [newTask, setNewTask] = useState({ title: '', department: 'Finance', priority: 'MEDIUM' });
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [selectedDept, setSelectedDept] = useState<string | null>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            // Fetch core coordination data
            const [tasksRes, messagesRes] = await Promise.all([
                api.get('/coordination/tasks'),
                api.get('/coordination/messages')
            ]);
            setTasks(tasksRes.data);
            setMessages(messagesRes.data);

            // Fetch employees separately (it might be restricted or fail)
            try {
                const employeesRes = await api.get('/employees');
                setEmployees(employeesRes.data);
            } catch (empErr) {
                console.warn("Could not fetch team members list:", empErr);
                setEmployees([]); // Non-critical failure
            }
        } catch (err) {
            console.error("Error fetching coordination data:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, []);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        if (!authUser) {
            alert("Session expired. Please log in again.");
            return;
        }

        const userId = authUser.id;

        if (!userId) {
            console.error("User context missing ID:", authUser);
            alert("System Error: Could not identify your user account. Please re-login.");
            return;
        }

        try {
            await api.post('/coordination/messages', {
                userId,
                content: newMessage
            });
            setNewMessage('');
            fetchData();
        } catch (err) {
            console.error("Error sending message:", err);
        }
    };

    const handleCreateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/coordination/tasks', newTask);
            setNewTask({ title: '', department: 'Finance', priority: 'MEDIUM' });
            setIsCreatingTask(false);
            fetchData();
        } catch (err) {
            console.error("Error creating task:", err);
        }
    };

    const toggleTask = async (id: string, currentStatus: string) => {
        try {
            await api.patch(`/coordination/tasks/${id}`, {
                status: currentStatus === 'PENDING' ? 'COMPLETED' : 'PENDING'
            });
            fetchData();
        } catch (err) {
            console.error("Error updating task:", err);
        }
    };

    const departments = ['Finance', 'HR', 'IT', 'Operations', 'Legal', 'Treasury'];

    // Group employees by department
    const employeesByDept = employees.reduce((acc: any, emp) => {
        const dept = emp.department || 'Other';
        if (!acc[dept]) acc[dept] = [];
        acc[dept].push(emp);
        return acc;
    }, {});

    if (loading && tasks.length === 0) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 size={40} className="animate-spin text-premium-accent" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header with Your Profile quick link */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm">
                <div>
                    <h1 className="text-3xl font-black text-premium-blue dark:text-white flex items-center gap-3">
                        <Share2 className="text-premium-accent" />
                        Coordination Center
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium italic">General Treasury Directorate • DGTCP Chad</p>
                </div>

                {authUser?.employee && (
                    <button
                        onClick={() => setSelectedEmployee(authUser.employee as Employee)}
                        className="flex items-center gap-3 bg-premium-accent/5 hover:bg-premium-accent/10 text-premium-accent p-4 rounded-2xl transition-all group"
                    >
                        <div className="w-10 h-10 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center shadow-sm border border-premium-accent/20">
                            {authUser.employee.photo ? (
                                <img src={`${API_BASE_URL}${authUser.employee.photo}`} alt="Me" className="w-full h-full object-cover rounded-xl" />
                            ) : (
                                <UserCircle size={24} />
                            )}
                        </div>
                        <div className="text-left">
                            <p className="text-[10px] font-black uppercase tracking-widest text-premium-blue dark:text-white/60">Your Identity</p>
                            <p className="text-sm font-bold truncate max-w-[150px]">{authUser.email}</p>
                        </div>
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Tasks Column */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="premium-card p-6 h-full flex flex-col">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold flex items-center gap-2">
                                <CheckSquare className="text-premium-accent" />
                                Action Items
                            </h2>
                            <button
                                onClick={() => setIsCreatingTask(true)}
                                className="p-2 bg-premium-accent/10 text-premium-accent rounded-xl hover:bg-premium-accent/20 transition-all shadow-sm"
                            >
                                <Plus size={20} />
                            </button>
                        </div>

                        {isCreatingTask && (
                            <form onSubmit={handleCreateTask} className="mb-6 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 animate-in slide-in-from-top duration-300">
                                <input
                                    type="text"
                                    placeholder="Task title..."
                                    className="w-full p-3 mb-3 rounded-xl border-0 bg-white dark:bg-slate-900 shadow-sm"
                                    value={newTask.title}
                                    onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                                    required
                                />
                                <div className="grid grid-cols-2 gap-3 mb-4">
                                    <select
                                        className="p-3 rounded-xl border-0 bg-white dark:bg-slate-900 shadow-sm"
                                        value={newTask.department}
                                        onChange={(e) => setNewTask({ ...newTask, department: e.target.value })}
                                    >
                                        {departments.map(d => <option key={d} value={d}>{d}</option>)}
                                    </select>
                                    <select
                                        className="p-3 rounded-xl border-0 bg-white dark:bg-slate-900 shadow-sm"
                                        value={newTask.priority}
                                        onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as any })}
                                    >
                                        <option value="LOW">Low</option>
                                        <option value="MEDIUM">Med</option>
                                        <option value="HIGH">High</option>
                                    </select>
                                </div>
                                <div className="flex gap-2">
                                    <button type="submit" className="flex-1 bg-premium-accent text-white py-2 rounded-xl font-bold">Create</button>
                                    <button type="button" onClick={() => setIsCreatingTask(false)} className="px-4 py-2 border border-slate-200 rounded-xl">Cancel</button>
                                </div>
                            </form>
                        )}

                        <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
                            {tasks.map(task => (
                                <div key={task.id} className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-premium-accent/30 transition-all group flex items-start gap-3">
                                    <button
                                        onClick={() => toggleTask(task.id, task.status)}
                                        className={`mt-1 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${task.status === 'COMPLETED' ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600'}`}
                                    >
                                        {task.status === 'COMPLETED' && <Plus size={14} className="rotate-45" />}
                                    </button>
                                    <div className="flex-1">
                                        <p className={`font-bold transition-all ${task.status === 'COMPLETED' ? 'line-through text-slate-400' : 'text-premium-blue dark:text-white'}`}>
                                            {task.title}
                                        </p>
                                        <div className="flex items-center gap-2 mt-2">
                                            <span className="text-[10px] font-black uppercase tracking-tighter bg-white dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-100 dark:border-slate-700">{task.department}</span>
                                            <span className={`text-[10px] font-black uppercase tracking-tighter px-2 py-0.5 rounded-md ${task.priority === 'HIGH' ? 'bg-red-50 text-red-600 border border-red-100' :
                                                task.priority === 'MEDIUM' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                                                    'bg-slate-100 text-slate-500'
                                                }`}>
                                                {task.priority}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Communication Center (Fixed Column) */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="premium-card p-6 h-[720px] flex flex-col relative overflow-hidden">
                        {/* Decorative Background Element */}
                        <div className="absolute top-0 right-0 w-32 h-32 bg-premium-accent/5 rounded-full -mr-16 -mt-16 blur-3xl"></div>

                        <div className="flex items-center justify-between mb-6 relative z-10">
                            <h2 className="text-xl font-bold flex items-center gap-3">
                                <MessageSquare className="text-premium-accent" />
                                Team Communication
                            </h2>
                            <div className="flex -space-x-3">
                                {employees.slice(0, 4).map(e => (
                                    <div key={e.id} className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 bg-slate-100 flex items-center justify-center text-[10px] font-bold overflow-hidden" title={e.firstName}>
                                        {e.photo ? (
                                            <img src={`${API_BASE_URL}${e.photo}`} className="w-full h-full object-cover" />
                                        ) : (
                                            <span>{e.firstName[0]}</span>
                                        )}
                                    </div>
                                ))}
                                {employees.length > 4 && (
                                    <div className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 bg-premium-accent text-white flex items-center justify-center text-[10px] font-bold relative z-10">
                                        +{employees.length - 4}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar">
                            {messages.map((msg, idx) => {
                                const isMe = msg.userId === authUser?.id;
                                const showAvatar = idx === 0 || messages[idx - 1].userId !== msg.userId;

                                return (
                                    <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                        {!isMe && showAvatar && (
                                            <button
                                                onClick={() => msg.user?.employee && setSelectedEmployee(msg.user.employee)}
                                                className="flex items-center gap-2 mb-1 px-1 group"
                                            >
                                                <div className="w-6 h-6 bg-premium-accent/10 rounded-lg flex items-center justify-center text-premium-accent text-[10px] font-black group-hover:bg-premium-accent group-hover:text-white transition-all overflow-hidden">
                                                    {msg.user?.employee?.photo ? (
                                                        <img src={`${API_BASE_URL}${msg.user.employee.photo}`} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <span>{msg.user?.fullName?.[0] || 'U'}</span>
                                                    )}
                                                </div>
                                                <span className="text-[10px] font-bold text-slate-400 group-hover:text-premium-accent transition-colors">{msg.user?.fullName}</span>
                                            </button>
                                        )}
                                        <div className={`max-w-[85%] p-4 rounded-3xl text-sm shadow-sm ${isMe ? 'bg-premium-accent text-white rounded-tr-none' : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-none border border-slate-100 dark:border-slate-800'
                                            }`}>
                                            {msg.content}
                                            <div className={`text-[9px] mt-2 opacity-60 font-medium ${isMe ? 'text-right' : ''}`}>
                                                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <form onSubmit={handleSendMessage} className="relative mt-auto">
                            <input
                                type="text"
                                placeholder="Type a message to the team..."
                                className="w-full p-5 pr-16 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-3xl focus:ring-4 focus:ring-premium-accent/10 focus:border-premium-accent transition-all text-sm font-medium"
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                            />
                            <button
                                type="submit"
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-3 bg-premium-accent text-white rounded-2xl hover:bg-premium-blue transition-all disabled:opacity-50"
                                disabled={!newMessage.trim()}
                            >
                                <Send size={20} />
                            </button>
                        </form>
                    </div>
                </div>

                {/* Team Members Column */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="premium-card p-6 h-[720px] flex flex-col">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                            <Users className="text-premium-accent" />
                            Team Members
                            <span className="ml-auto text-xs font-black bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full text-slate-500">
                                {employees.length}
                            </span>
                        </h2>

                        <div className="space-y-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
                            {Object.entries(employeesByDept).map(([dept, deptEmps]: [string, any]) => (
                                <div key={dept} className="space-y-2">
                                    <button
                                        onClick={() => setSelectedDept(selectedDept === dept ? null : dept)}
                                        className="w-full flex items-center justify-between p-3 bg-premium-gray dark:bg-slate-800/50 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 transition-all font-bold text-slate-700 dark:text-slate-300"
                                    >
                                        <span className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-premium-accent"></div>
                                            {dept}
                                        </span>
                                        <span className="text-[10px] bg-white dark:bg-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-600 shadow-sm">{deptEmps.length}</span>
                                    </button>

                                    {(selectedDept === dept || selectedDept === null) && (
                                        <div className="space-y-2 pl-4 animate-in slide-in-from-left duration-200">
                                            {deptEmps.map((emp: Employee) => (
                                                <button
                                                    key={emp.id}
                                                    onClick={() => setSelectedEmployee(emp)}
                                                    className="w-full flex items-center gap-3 p-3 hover:bg-white dark:hover:bg-slate-800 rounded-2xl transition-all group"
                                                >
                                                    <div className="w-10 h-10 bg-slate-100 dark:bg-slate-900 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-premium-accent/10 group-hover:text-premium-accent font-bold transition-all overflow-hidden border border-slate-200 dark:border-slate-800">
                                                        {emp.photo ? (
                                                            <img src={`${API_BASE_URL}${emp.photo}`} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <span>{emp.firstName[0]}</span>
                                                        )}
                                                    </div>
                                                    <div className="text-left">
                                                        <p className="text-sm font-bold text-premium-blue dark:text-white group-hover:text-premium-accent transition-colors">
                                                            {emp.firstName} {emp.lastName}
                                                        </p>
                                                        <p className="text-[10px] font-black uppercase tracking-tighter text-slate-400">{emp.position}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Employee Detail Modal */}
            {selectedEmployee && (
                <EmployeeDetailModal
                    employee={selectedEmployee}
                    onClose={() => setSelectedEmployee(null)}
                />
            )}
        </div>
    );
};

export default Coordination;
