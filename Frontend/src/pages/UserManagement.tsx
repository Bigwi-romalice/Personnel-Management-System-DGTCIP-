import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Users,
    Lock,
    UserPlus,
    Activity,
    Loader2,
    X
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

const ROLE_STYLES: Record<string, string> = {
    ADMIN: 'bg-blue-900 text-white',
    HR: 'bg-blue-100 text-blue-700',
    SUPERVISOR: 'bg-emerald-100 text-emerald-700',
    IT_ASSISTANCE: 'bg-violet-100 text-violet-700',
    STAFF: 'bg-slate-100 text-slate-500',
};

const ROLE_LABELS: Record<string, string> = {
    ADMIN: 'ADMIN',
    HR: 'HR',
    SUPERVISOR: 'SUPERVISOR',
    IT_ASSISTANCE: 'IT ASSIST.',
    STAFF: 'STAFF',
};

interface User {
    id: string;
    fullName: string;
    email: string;
    role: string;
    department: string;
    employee?: {
        coordination?: string;
    };
}

interface ActivityLog {
    id: string;
    action: string;
    resource?: string;
    details: string;
    timestamp?: string;
    createdAt: string;
    user?: User;
}

const RoleBadge = ({ role }: { role: string }) => (
    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${ROLE_STYLES[role] || 'bg-slate-100 text-slate-500'}`}>
        {ROLE_LABELS[role] || role}
    </span>
);

const UserManagement = () => {
    const { t } = useTranslation();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [isUpdating, setIsUpdating] = useState<string | null>(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showResetModal, setShowResetModal] = useState<string | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [isResetting, setIsResetting] = useState(false);
    const [activeTab, setActiveTab] = useState<'users' | 'logs'>('users');
    const [logs, setLogs] = useState<ActivityLog[]>([]);
    const [loadingLogs, setLoadingLogs] = useState(false);

    const [createData, setCreateData] = useState({
        fullName: '',
        email: '',
        password: '',
        department: 'Operations',
        role: 'STAFF'
    });
    const [isCreating, setIsCreating] = useState(false);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/users');
            setUsers(response.data);
        } catch (err) {
            console.error("Error fetching users:", err);
        } finally {
            setLoading(false);
        }
    };

    const fetchLogs = async () => {
        setLoadingLogs(true);
        try {
            // We'll need to create this endpoint
            const res = await api.get('/users/logs');
            setLogs(res.data);
        } catch (err) {
            console.error("Error fetching logs:", err);
        } finally {
            setLoadingLogs(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'users') fetchUsers();
        else fetchLogs();
    }, [activeTab]);

    const handleUpdateRole = async (userId: string, newRole: string) => {
        setIsUpdating(userId);
        try {
            await api.put(`/users/${userId}/role`, { role: newRole });
            fetchUsers();
        } catch {
            alert("Failed to update user role");
        } finally {
            setIsUpdating(null);
        }
    };

    const handleCreateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsCreating(true);
        try {
            await api.post('/auth/register', createData);
            setShowCreateModal(false);
            setCreateData({
                fullName: '',
                email: '',
                password: '',
                department: 'Operations',
                role: 'STAFF'
            });
            fetchUsers();
        } catch (err: unknown) {
            let msg = "Failed to create user";
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || msg;
            }
            alert(msg);
        } finally {
            setIsCreating(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!showResetModal || !newPassword) return;
        setIsResetting(true);
        try {
            await api.post('/auth/admin-reset-password', {
                userId: showResetModal,
                newPassword: newPassword
            });
            alert("Password has been reset successfully.");
            setShowResetModal(null);
            setNewPassword('');
        } catch (err: unknown) {
            let msg = "Failed to reset password";
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || msg;
            }
            alert(msg);
        } finally {
            setIsResetting(false);
        }
    };

    if (loading && users.length === 0 && activeTab === 'users') {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 size={40} className="animate-spin text-premium-accent" />
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-bold text-premium-blue dark:text-white flex items-center gap-3">
                        <Lock className="text-premium-accent" />
                        {t('userManagement', { defaultValue: 'System & User Management' })}
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">{t('userManagementSubtitle', { defaultValue: 'Role-based security • IT Administrative toolbox • DGTCP' })}</p>
                </div>
                <div className="flex gap-3">
                    <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl flex">
                        <button
                            onClick={() => setActiveTab('users')}
                            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'users' ? 'bg-white dark:bg-slate-700 text-premium-accent shadow-sm' : 'text-slate-400'}`}
                        >
                            {t('directory', { defaultValue: 'Directory' })}
                        </button>
                        <button
                            onClick={() => setActiveTab('logs')}
                            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'logs' ? 'bg-white dark:bg-slate-700 text-premium-accent shadow-sm' : 'text-slate-400'}`}
                        >
                            {t('systemLogs', { defaultValue: 'System Logs' })}
                        </button>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="btn-primary flex items-center space-x-2 shadow-lg shadow-blue-500/20"
                    >
                        <UserPlus size={18} />
                        <span>{t('onboardUser', { defaultValue: 'Onboard User' })}</span>
                    </button>
                </div>
            </div>

            {/* Create User Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md animate-in zoom-in duration-300 border border-slate-100 dark:border-slate-800">
                        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-premium-blue dark:text-white">{t('onboardNewUser', { defaultValue: 'Onboard New User' })}</h3>
                            <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleCreateUser} className="p-6 space-y-4">
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Full Name</label>
                                <input
                                    required
                                    type="text"
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm outline-none focus:ring-2 focus:ring-premium-accent/20 dark:text-white"
                                    placeholder="e.g. Moussa Idriss"
                                    value={createData.fullName}
                                    onChange={(e) => setCreateData({ ...createData, fullName: e.target.value })}
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email Address</label>
                                <input
                                    required
                                    type="email"
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm outline-none focus:ring-2 focus:ring-premium-accent/20 dark:text-white"
                                    placeholder="m.idriss@dgtcip.gov.td"
                                    value={createData.email}
                                    onChange={(e) => setCreateData({ ...createData, email: e.target.value })}
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Password</label>
                                <input
                                    required
                                    type="password"
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm outline-none focus:ring-2 focus:ring-premium-accent/20 dark:text-white"
                                    placeholder="••••••••"
                                    value={createData.password}
                                    onChange={(e) => setCreateData({ ...createData, password: e.target.value })}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Department</label>
                                    <select
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm outline-none appearance-none dark:text-white"
                                        value={createData.department}
                                        onChange={(e) => setCreateData({ ...createData, department: e.target.value })}
                                    >
                                        <option value="Treasury">Treasury</option>
                                        <option value="Human Resources">Human Resources</option>
                                        <option value="Finance">Finance</option>
                                        <option value="Operations">Operations</option>
                                        <option value="IT">IT</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Initial Role</label>
                                    <select
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm outline-none appearance-none dark:text-white"
                                        value={createData.role}
                                        onChange={(e) => setCreateData({ ...createData, role: e.target.value })}
                                    >
                                        <option value="STAFF">STAFF</option>
                                        <option value="SUPERVISOR">SUPERVISOR</option>
                                        <option value="IT_ASSISTANCE">IT_ASSISTANCE</option>
                                        <option value="HR">HR</option>
                                        <option value="ADMIN">ADMIN</option>
                                    </select>
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={isCreating}
                                className="w-full py-4 bg-premium-accent text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 mt-4"
                            >
                                {isCreating ? t('synchronizing', { defaultValue: 'Synchronizing...' }) : t('finalizeAccountCreation', { defaultValue: 'Finalize Account Creation' })}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Reset Password Modal */}
            {showResetModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-sm animate-in zoom-in duration-300 border border-slate-100 dark:border-slate-800">
                        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-premium-blue dark:text-white">Reset Password</h3>
                            <button onClick={() => setShowResetModal(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleResetPassword} className="p-6 space-y-4">
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">New Administrative Password</label>
                                <input
                                    required
                                    type="password"
                                    autoFocus
                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm outline-none focus:ring-2 focus:ring-rose-500/20 dark:text-white"
                                    placeholder="Enter new password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={isResetting}
                                className="w-full py-4 bg-rose-500 text-white rounded-xl font-bold shadow-lg shadow-rose-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 mt-4"
                            >
                                {isResetting ? 'Overwriting...' : 'Execute Password Reset'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <div className="lg:col-span-1 space-y-6">
                    <div className="premium-card p-6 space-y-4">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Roles</h4>
                        <div className="space-y-3">
                            {[
                                { role: 'ADMIN', color: 'text-blue-900' },
                                { role: 'HR', color: 'text-blue-500' },
                                { role: 'SUPERVISOR', color: 'text-emerald-600' },
                                { role: 'IT_ASSISTANCE', color: 'text-violet-500' },
                                { role: 'STAFF', color: 'text-slate-500' },
                            ].map((r) => {
                                const count = users.filter(u => u.role === r.role).length;
                                return (
                                    <div key={r.role} className="flex justify-between items-center text-sm">
                                        <span className="font-semibold text-slate-600 dark:text-slate-300">{r.role}</span>
                                        <span className={`font-bold ${r.color}`}>{count}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="premium-card p-6 space-y-4">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Security Policies</h4>
                        <div className="space-y-4">
                            <div className="flex items-center space-x-3">
                                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">2FA Enabled for Admins</span>
                            </div>
                            <div className="flex items-center space-x-3">
                                <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Session Timeout: 8 Hours</span>
                            </div>
                        </div>
                        <button className="w-full py-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-[10px] font-bold text-slate-400 uppercase hover:bg-slate-100 dark:hover:bg-slate-700 transition-all border border-slate-100 dark:border-slate-700">
                            Update Security Profile
                        </button>
                    </div>
                </div>

                <div className="lg:col-span-3 space-y-6">
                    {activeTab === 'users' ? (
                        <div className="premium-card overflow-hidden">
                            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900">
                                <h4 className="text-lg font-bold text-premium-blue dark:text-white">System Directory</h4>
                                <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                                    <Activity size={14} className="text-blue-400" />
                                    <span>{users.length} TOTAL USERS</span>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                            <th className="px-6 py-4">User Identity</th>
                                            <th className="px-6 py-4">Assigned Role</th>
                                            <th className="px-6 py-4">Coordination</th>
                                            <th className="px-6 py-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                                        {users.map((u) => (
                                            <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center space-x-3">
                                                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 border border-slate-200 dark:border-slate-700">
                                                            <Users size={16} />
                                                        </div>
                                                        <span className="text-sm font-bold text-premium-blue dark:text-slate-200">{u.email}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <RoleBadge role={u.role} />
                                                        <select
                                                            value={u.role}
                                                            disabled={isUpdating === u.id}
                                                            onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                                                            className="text-xs font-bold bg-slate-50 dark:bg-slate-800 border-none rounded-lg px-2 py-1 outline-none focus:ring-1 focus:ring-premium-accent dark:text-slate-300"
                                                        >
                                                            <option value="STAFF">STAFF</option>
                                                            <option value="SUPERVISOR">SUPERVISOR</option>
                                                            <option value="IT_ASSISTANCE">IT_ASSISTANCE</option>
                                                            <option value="HR">HR</option>
                                                            <option value="ADMIN">ADMIN</option>
                                                        </select>
                                                        {isUpdating === u.id && <Loader2 size={14} className="animate-spin text-premium-accent" />}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400">
                                                    {u.employee?.coordination || 'Direction Générale'}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center justify-end space-x-1">
                                                        <button
                                                            onClick={() => setShowResetModal(u.id)}
                                                            className="p-2 text-slate-400 hover:text-rose-500 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                                                            title="Administrative Password Reset"
                                                        >
                                                            <Lock size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <div className="premium-card overflow-hidden">
                            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900">
                                <h4 className="text-lg font-bold text-premium-blue dark:text-white">System Audit Chain</h4>
                                <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                                    <Activity size={14} className="text-amber-500" />
                                    <span>LIVE MONITORING</span>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                {loadingLogs ? (
                                    <div className="p-12 text-center">
                                        <Loader2 size={32} className="mx-auto animate-spin text-premium-accent" />
                                    </div>
                                ) : logs.length > 0 ? (
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                                <th className="px-6 py-4">Timestamp</th>
                                                <th className="px-6 py-4">Action</th>
                                                <th className="px-6 py-4">Resource</th>
                                                <th className="px-6 py-4">Details</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                                            {logs.map((log) => (
                                                <tr key={log.id} className="text-xs">
                                                    <td className="px-6 py-4 text-slate-400 font-mono">
                                                        {new Date(log.timestamp || log.createdAt).toLocaleTimeString()}
                                                    </td>
                                                    <td className="px-6 py-4 font-bold text-premium-blue dark:text-slate-200">
                                                        {log.action}
                                                    </td>
                                                    <td className="px-6 py-4 uppercase tracking-tighter font-black text-premium-accent">
                                                        {log.resource}
                                                    </td>
                                                    <td className="px-6 py-4 text-slate-500 line-clamp-1">
                                                        {log.details}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                ) : (
                                    <div className="p-20 text-center text-slate-400">
                                        <Activity size={48} className="mx-auto mb-4 opacity-20" />
                                        <p className="font-bold uppercase tracking-widest text-[10px]">No audit logs recorded yet</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UserManagement;
