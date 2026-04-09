import { useState, useEffect } from 'react';
import axios from 'axios';
import api from '../services/api';
import {
    FileText,
    Send,
    CheckCircle2,
    XCircle,
    Loader2
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface LeaveRequest {
    id: string;
    type: string;
    startDate: string;
    endDate: string;
    reason: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    employeeId: string;
    employee?: {
        firstName: string;
        lastName: string;
        department: string;
    };
}

const LeaveManagement = () => {
    const { t } = useTranslation();
    const [requests, setRequests] = useState<LeaveRequest[]>([]);
    const [loading, setLoading] = useState(true);

    const [form, setForm] = useState({
        type: 'ANNUAL',
        startDate: '',
        endDate: '',
        reason: '',
        employeeId: '' // This should come from logged in user or selected employee
    });

    const fetchLeaves = async () => {
        setLoading(true);
        try {
            const response = await api.get('/leave');
            setRequests(response.data);

            // Set current employee ID from localStorage for submission
            const userStr = localStorage.getItem('user');
            if (userStr) {
                const user = JSON.parse(userStr);
                const empId = user.employeeId || user.employee?.id;
                if (empId) {
                    setForm(prev => ({ ...prev, employeeId: empId }));
                }
            }
        } catch (err) {
            console.error("Error fetching leave requests:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLeaves();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const userStr = localStorage.getItem('user');
        if (!userStr) {
            alert("User not logged in.");
            return;
        }
        const user = JSON.parse(userStr);
        const empId = user.employeeId || user.employee?.id;
        if (!empId) {
            alert("No associated employee ID found.");
            return;
        }

        const submissionForm = {
            ...form,
            employeeId: empId,
            startDate: new Date(form.startDate).toISOString(),
            endDate: new Date(form.endDate).toISOString()
        };

        try {
            await api.post('/leave/request', submissionForm);
            alert("Leave request submitted successfully!");
            setForm({ ...form, startDate: '', endDate: '', reason: '' });
            fetchLeaves();
        } catch (err: unknown) {
            console.error("Leave Submission Error:", err);
            let errorMessage = "Failed to submit request";
            if (axios.isAxiosError(err)) {
                errorMessage = err.response?.data?.message || err.response?.data?.error || errorMessage;
            }
            alert(`Error: ${errorMessage}`);
        }
    };

    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    const isHrOrAdmin = user?.role === 'HR' || user?.role === 'ADMIN';

    const [activeTab, setActiveTab] = useState('history');

    const handleUpdateStatus = async (requestId: string, status: 'APPROVED' | 'REJECTED') => {
        if (!user || !user.id) {
            alert("User session invalid. Please log in again.");
            return;
        }
        try {
            await api.patch(`/leave/${requestId}`, {
                status,
                approvedBy: user.id
            });
            alert(`Request ${status.toLowerCase()} successfully!`);
            fetchLeaves();
        } catch (err: unknown) {
            console.error("Status Update Error:", err);
            let msg = "Failed to update status.";
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || err.message || msg;
            }
            alert(`Error: ${msg}`);
        }
    };

    // Calculate actual used days including weekends for simplicity, or just difference between start and end + 1
    const calculateDays = (start: string, end: string) => {
        const startDate = new Date(start);
        const endDate = new Date(end);
        const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    };

    const usedDays = requests
        .filter(r => r.status === 'APPROVED' && (r.employeeId === (user?.employee?.id || user?.employeeId)))
        .reduce((sum, r) => sum + calculateDays(r.startDate, r.endDate), 0);

    const pendingDays = requests
        .filter(r => r.status === 'PENDING' && (r.employeeId === (user?.employee?.id || user?.employeeId)))
        .reduce((sum, r) => sum + calculateDays(r.startDate, r.endDate), 0);

    const baseAllowance = user?.employee?.totalLeaveDays || 30;

    const stats = {
        available: baseAllowance - usedDays - pendingDays,
        used: usedDays,
        pending: pendingDays
    };

    const pendingApprovals = requests.filter(r => r.status === 'PENDING');

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-bold text-premium-blue">{t('leaveManagement', { defaultValue: 'Leave Management' })}</h2>
                    <p className="text-slate-500 mt-1">{t('leaveSubtitle', { defaultValue: 'Request and workflow tracking • DGTCP' })}</p>
                </div>
                {isHrOrAdmin && (
                    <div className="flex bg-slate-100 p-1 rounded-xl">
                        <button
                            onClick={() => setActiveTab('history')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'history' ? 'bg-white text-premium-accent shadow-sm' : 'text-slate-400'}`}
                        >
                            {t('allHistory', { defaultValue: 'ALL HISTORY' })}
                        </button>
                        <button
                            onClick={() => setActiveTab('approvals')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${activeTab === 'approvals' ? 'bg-white text-premium-accent shadow-sm' : 'text-slate-400'}`}
                        >
                            {t('pendingApprovalsTab', { defaultValue: 'PENDING APPROVALS' })}
                            {pendingApprovals.length > 0 && (
                                <span className="w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center text-[10px]">
                                    {pendingApprovals.length}
                                </span>
                            )}
                        </button>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {activeTab === 'history' && (
                    <div className="lg:col-span-1 premium-card p-8 space-y-6">
                        <h4 className="text-lg font-bold border-b border-slate-100 pb-4">{t('submitLeaveRequest', { defaultValue: 'Submit Leave Request' })}</h4>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Leave Type</label>
                                <select
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-premium-accent/20 appearance-none"
                                    value={form.type}
                                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                                >
                                    <option value="ANNUAL">{t('annualLeave', { defaultValue: 'Annual Leave' })}</option>
                                    <option value="SICK">{t('sickLeave', { defaultValue: 'Sick Leave' })}</option>
                                    <option value="UNPAID">{t('unpaidLeave', { defaultValue: 'Unpaid Leave' })}</option>
                                    <option value="MATERNITY">{t('maternityLeave', { defaultValue: 'Maternity/Paternity' })}</option>
                                </select>
                            </div>
                            <div className="grid grid-cols-1 gap-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Start Date</label>
                                    <input
                                        type="date"
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-premium-accent/20"
                                        value={form.startDate}
                                        onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">End Date</label>
                                    <input
                                        type="date"
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-premium-accent/20"
                                        value={form.endDate}
                                        onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Reason</label>
                                <textarea
                                    rows={3}
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-premium-accent/20 resize-none"
                                    placeholder="Briefly explain the reason..."
                                    value={form.reason}
                                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                                    required
                                ></textarea>
                            </div>
                            <button type="submit" className="w-full btn-primary py-4 flex items-center justify-center space-x-2">
                                <Send size={18} />
                                <span>{t('submitApplication', { defaultValue: 'Submit Application' })}</span>
                            </button>
                        </form>
                    </div>
                )}

                <div className={`${activeTab === 'history' ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-6`}>
                    {activeTab === 'history' && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                            <div className="premium-card p-6 border-l-4 border-blue-600">
                                <p className="text-xs font-bold text-slate-400 uppercase">{t('available', { defaultValue: 'Available' })}</p>
                                <h4 className="text-2xl font-bold text-premium-blue">{stats.available} {t('days')}</h4>
                            </div>
                            <div className="premium-card p-6 border-l-4 border-blue-400">
                                <p className="text-xs font-bold text-slate-400 uppercase">{t('used', { defaultValue: 'Used' })}</p>
                                <h4 className="text-2xl font-bold text-premium-blue">{stats.used} {t('days')}</h4>
                            </div>
                            <div className="premium-card p-6 border-l-4 border-blue-200">
                                <p className="text-xs font-bold text-slate-400 uppercase">{t('pending', { defaultValue: 'Pending' })}</p>
                                <h4 className="text-2xl font-bold text-premium-blue">{stats.pending} {t('days', { defaultValue: 'Days' })}</h4>
                            </div>
                        </div>
                    )}

                    <div className="premium-card overflow-hidden">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                            <h4 className="text-lg font-bold">
                                {activeTab === 'history' ? t('myLeaveHistory', { defaultValue: 'My Leave History' }) : t('pendingLeaveApprovals', { defaultValue: 'Pending Leave Approvals' })}
                            </h4>
                            <button onClick={fetchLeaves} className="text-premium-accent text-sm font-bold hover:underline">{t('refresh')}</button>
                        </div>
                        <div className="overflow-x-auto">
                            {loading ? (
                                <div className="p-12 text-center text-slate-400">
                                    <Loader2 size={40} className="mx-auto mb-4 animate-spin text-slate-300" />
                                    <p>Loading records...</p>
                                </div>
                            ) : (
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="bg-slate-50 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                            <th className="px-6 py-4">Employee</th>
                                            <th className="px-6 py-4">Type</th>
                                            <th className="px-6 py-4">Period</th>
                                            <th className="px-6 py-4">Status</th>
                                            <th className="px-6 py-4">
                                                {activeTab === 'history' ? 'Action' : 'Review Decision'}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {(activeTab === 'history' ? requests : pendingApprovals).map((req) => (
                                            <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold text-premium-blue">
                                                            {req.employee ? `${req.employee.firstName} ${req.employee.lastName}` : '---'}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400">{req.employee?.department}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center space-x-3">
                                                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
                                                            <FileText size={16} />
                                                        </div>
                                                        <span className="text-sm font-bold text-premium-blue">{req.type}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm text-slate-500 font-medium whitespace-nowrap">
                                                            {new Date(req.startDate).toLocaleDateString()} - {new Date(req.endDate).toLocaleDateString()}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 italic">"{req.reason}"</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${req.status === 'APPROVED' ? 'bg-blue-600 text-white' :
                                                        req.status === 'REJECTED' ? 'bg-slate-200 text-slate-600' : 'bg-blue-100 text-blue-600'
                                                        }`}>
                                                        {req.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    {activeTab === 'history' ? (
                                                        <button className="text-slate-400 hover:text-rose-500 transition-colors">
                                                            <XCircle size={18} />
                                                        </button>
                                                    ) : (
                                                        <div className="flex items-center space-x-2">
                                                            <button
                                                                onClick={() => handleUpdateStatus(req.id, 'APPROVED')}
                                                                className="p-1.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors shadow-sm"
                                                                title="Approve Request"
                                                            >
                                                                <CheckCircle2 size={18} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleUpdateStatus(req.id, 'REJECTED')}
                                                                className="p-1.5 bg-slate-100 text-slate-400 rounded-lg hover:bg-slate-200 transition-colors shadow-sm"
                                                                title="Reject Request"
                                                            >
                                                                <XCircle size={18} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                        {(activeTab === 'history' ? requests : pendingApprovals).length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="text-center py-12 text-slate-400 font-medium">
                                                    No leave requests found.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LeaveManagement;
