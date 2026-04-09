import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import api, { API_BASE_URL } from '../services/api';
import {
    Users,
    Mail,
    Phone,
    Briefcase,
    MapPin,
    X,
    FileText,
    Download,
    Loader2,
    Calendar,
    Activity
} from 'lucide-react';

interface Document {
    id: string;
    name: string;
    type: string;
    url: string;
}

export interface Employee {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    position: string;
    department: string;
    coordination: string;
    employeeNumber: string;
    hireDate: string;
    status: string;
    photo?: string;
    totalLeaveDays?: number;
    usedLeaveDays?: number;
    user?: {
        role: string;
    };
}

interface EmployeeDetailModalProps {
    employee: Employee;
    onClose: () => void;
}

const EmployeeDetailModal = ({ employee, onClose }: EmployeeDetailModalProps) => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const { user } = useAuth();
    const [docs, setDocs] = useState<Document[]>([]);
    const [loadingDocs, setLoadingDocs] = useState(false);

    const fetchDocs = useCallback(async () => {
        // Security logic: check if user is allowed to see these docs
        const isOwner = user?.employee?.id === employee.id;
        const canManage = user?.role === 'ADMIN' || user?.role === 'HR';

        if (!isOwner && !canManage) {
            setDocs([]);
            return;
        }

        setLoadingDocs(true);
        try {
            const res = await api.get(`/documents/employee/${employee.id}`);
            setDocs(res.data);
        } catch (err) {
            console.error("Error fetching docs:", err);
        } finally {
            setLoadingDocs(false);
        }
    }, [employee.id, user?.employee?.id, user?.role]);

    useEffect(() => {
        if (employee) {
            fetchDocs();
        }
    }, [employee, fetchDocs]);

    if (!employee) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in duration-300 border border-slate-100 dark:border-slate-800">
                <div className={`p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30 ${isRtl ? 'flex-row-reverse' : ''}`}>
                    <div className={`flex items-center gap-4 ${isRtl ? 'flex-row-reverse text-right' : ''}`}>
                        <div className="w-14 h-14 bg-premium-accent/10 rounded-2xl flex items-center justify-center text-premium-accent font-black text-xl overflow-hidden border-2 border-white dark:border-slate-800 shadow-sm">
                            {employee.photo ? (
                                <img src={`${API_BASE_URL}${employee.photo}`} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <span>{employee.firstName?.[0]}{employee.lastName?.[0]}</span>
                            )}
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-premium-blue dark:text-white">{employee.firstName} {employee.lastName}</h3>
                            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">{employee.employeeNumber}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-all text-slate-400">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8 overflow-y-auto max-h-[70vh]">
                    <div className="space-y-6">
                        <div>
                            <h4 className="text-[10px] font-black text-premium-accent uppercase tracking-widest mb-3">{t('professionalDossier', { defaultValue: 'Professional Dossier' })}</h4>
                            <div className="space-y-4">
                                <div className={`flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300 font-medium ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    <Briefcase size={16} className="text-slate-400" />
                                    <span>{employee.position}</span>
                                </div>
                                <div className={`flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300 font-medium ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    <Users size={16} className="text-slate-400" />
                                    <span>{employee.department}</span>
                                </div>
                                <div className={`flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300 font-medium ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    <MapPin size={16} className="text-slate-400" />
                                    <span>{t('coordination')}: {employee.coordination || 'Direction Générale'}</span>
                                </div>
                                <div className={`flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300 font-medium ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    <Calendar size={16} className="text-slate-400" />
                                    <span>{t('joinedDate', { defaultValue: 'Joined' })}: {new Date(employee.hireDate).toLocaleDateString(i18n.language)}</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <h4 className="text-[10px] font-black text-premium-accent uppercase tracking-widest mb-3">{t('contactChannels', { defaultValue: 'Contact Channels' })}</h4>
                            <div className="space-y-4">
                                <div className={`flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300 font-medium ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    <Mail size={16} className="text-slate-400" />
                                    <span>{employee.email}</span>
                                </div>
                                <div className={`flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300 font-medium ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    <Phone size={16} className="text-slate-400" />
                                    <span>{employee.phone || 'N/A'}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <h4 className={`text-[10px] font-black text-premium-accent uppercase tracking-widest mb-3 flex items-center justify-between ${isRtl ? 'flex-row-reverse' : ''}`}>
                                {t('personalDocuments', { defaultValue: 'Personal Documents' })}
                                {loadingDocs && <Loader2 size={12} className="animate-spin" />}
                            </h4>
                            <div className="space-y-2">
                                {docs.length > 0 ? (
                                    docs.map(doc => (
                                        <div key={doc.id} className={`p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center gap-3 group hover:border-premium-accent/30 transition-all ${isRtl ? 'flex-row-reverse text-right' : ''}`}>
                                            <div className="p-2 bg-white dark:bg-slate-800 rounded-lg text-slate-400 group-hover:text-premium-accent transition-colors">
                                                <FileText size={18} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-bold text-premium-blue dark:text-slate-200 truncate">{doc.name}</p>
                                                <p className="text-[10px] text-slate-400 uppercase font-black tracking-tighter">{doc.type}</p>
                                            </div>
                                            <a
                                                href={`${API_BASE_URL}${doc.url}`}
                                                target="_blank"
                                                className="p-2 text-slate-300 hover:text-premium-accent transition-colors"
                                            >
                                                <Download size={16} />
                                            </a>
                                        </div>
                                    ))
                                ) : !loadingDocs ? (
                                    <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/20 rounded-2xl border-2 border-dashed border-slate-100 dark:border-slate-800">
                                        <FileText size={32} className="mx-auto text-slate-200 mb-2" />
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">
                                            {!(user?.employee?.id === employee.id || user?.role === 'ADMIN' || user?.role === 'HR')
                                                ? t('restrictedAccess', { defaultValue: 'Restricted (Admin/Owner Only)' })
                                                : t('noDocumentsUploaded', { defaultValue: 'No documents uploaded' })}
                                        </p>
                                    </div>
                                ) : null}
                            </div>
                        </div>

                        <div>
                            <h4 className={`text-[10px] font-black text-premium-accent uppercase tracking-widest mb-3 ${isRtl ? 'text-right' : ''}`}>{t('leaveBalance', { defaultValue: 'Leave Statistics' })}</h4>
                            <div className={`p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-900/5 dark:border dark:border-blue-800/20 grid grid-cols-2 gap-4 ${isRtl ? 'text-right' : ''}`}>
                                <div>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase">{t('used', { defaultValue: 'Used' })}</p>
                                    <p className="text-lg font-bold text-premium-blue dark:text-blue-400">{employee.usedLeaveDays || 0} {t('days', { defaultValue: 'Days' })}</p>
                                </div>
                                <div className={isRtl ? 'text-left border-r border-blue-100 dark:border-blue-800/30' : 'text-right border-l border-blue-100 dark:border-blue-800/30'}>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase">{t('available', { defaultValue: 'Available' })}</p>
                                    <p className="text-lg font-bold text-emerald-600">{(employee.totalLeaveDays || 30) - (employee.usedLeaveDays || 0)} {t('days', { defaultValue: 'Days' })}</p>
                                </div>
                            </div>
                        </div>

                        <div>
                            <h4 className={`text-[10px] font-black text-premium-accent uppercase tracking-widest mb-3 ${isRtl ? 'text-right' : ''}`}>{t('accountStatus', { defaultValue: 'Account Status' })}</h4>
                            <div className={`p-4 rounded-2xl flex items-center justify-between ${employee.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/10 dark:text-emerald-400' : 'bg-slate-50 text-slate-500'} ${isRtl ? 'flex-row-reverse' : ''}`}>
                                <div className={`flex items-center gap-3 ${isRtl ? 'flex-row-reverse' : ''}`}>
                                    <Activity size={18} />
                                    <span className="text-xs font-black uppercase tracking-widest">{t(`status_${employee.status}`, { defaultValue: employee.status })}</span>
                                </div>
                                <div className="w-2 h-2 rounded-full bg-current animate-pulse"></div>
                            </div>
                        </div>

                        {/* Admin/HR/Supervisor Mark Absent Action */}
                        {(user?.role === 'ADMIN' || user?.role === 'HR' || user?.role === 'SUPERVISOR') && (
                            <div>
                                <h4 className={`text-[10px] font-black text-rose-500 uppercase tracking-widest mb-3 ${isRtl ? 'text-right' : ''}`}>{t('attendanceControl', { defaultValue: 'Attendance Control' })}</h4>
                                <button
                                    onClick={async () => {
                                        if (window.confirm(t('confirmMarkAbsent', { defaultValue: `Mark ${employee.firstName} as ABSENT for today?`, name: employee.firstName }))) {
                                            try {
                                                await api.post('/attendance/mark-absent', { employeeId: employee.id });
                                                alert(t('markAbsentSuccess', { defaultValue: "Employee marked as absent. Cumulative count updated." }));
                                                onClose();
                                            } catch (err: unknown) {
                                                let msg = t('markAbsentFailed', { defaultValue: "Failed to mark absent" });
                                                if (axios.isAxiosError(err)) {
                                                    msg = err.response?.data?.message || msg;
                                                }
                                                alert(msg);
                                            }
                                        }
                                    }}
                                    className="w-full py-4 bg-rose-50 text-rose-600 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-rose-100 transition-all border border-rose-100 flex items-center justify-center gap-2"
                                >
                                    <Calendar size={16} />
                                    {t('markAbsentToday', { defaultValue: 'Mark Absent Today' })}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EmployeeDetailModal;
