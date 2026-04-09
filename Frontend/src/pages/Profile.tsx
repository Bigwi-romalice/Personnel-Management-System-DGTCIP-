import React, { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSearchParams } from 'react-router-dom';
import {
    User as UserIcon,
    Mail,
    Phone,
    MapPin,
    Briefcase,
    Calendar,
    Shield,
    Camera,
    CheckCircle2,
    Clock,
    Lock,
    Save,
    X,
    Settings as SettingsIcon,
    Moon,
    Sun,
    Loader2,
    Bell,
    Upload,
    FileText,
    Trash2,
    Eye,
    Download,
    FileBadge
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api, { API_BASE_URL } from '../services/api';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';
import type { User } from '../types';

const Profile = () => {
    const { t } = useTranslation();
    const { theme, toggleTheme } = useTheme();
    const { user, setUser } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = searchParams.get('tab') || 'overview';

    const employee = user?.employee;

    const setActiveTab = (tab: string) => {
        setSearchParams({ tab });
    };

    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const [profileForm, setProfileForm] = useState({
        firstName: employee?.firstName || '',
        lastName: employee?.lastName || '',
        phone: employee?.phone || '',
        coordination: employee?.coordination || ''
    });

    const [passwordForm, setPasswordForm] = useState({
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    interface PersonalDocument {
        id: string;
        name: string;
        type: string;
        url: string;
        createdAt: string;
    }

    // ── Personal Documents ──
    const [personalDocs, setPersonalDocs] = useState<PersonalDocument[]>([]);
    const [docsLoading, setDocsLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [docType, setDocType] = useState('ID');
    const [deletingDocId, setDeletingDocId] = useState<string | null>(null);
    const docFileRef = useRef<HTMLInputElement>(null);

    const fetchPersonalDocs = useCallback(async () => {
        if (!employee?.id) return;
        setDocsLoading(true);
        try {
            // Use the new /my endpoint to only get own documents
            const res = await api.get('/documents/my');
            setPersonalDocs(res.data);
        } catch (err) {
            console.error('Error fetching docs:', err);
        } finally {
            setDocsLoading(false);
        }
    }, [employee?.id]);

    useEffect(() => {
        if (activeTab === 'documents') {
            fetchPersonalDocs();
        }
    }, [activeTab, fetchPersonalDocs]);

    const handleDocUpload = async (file: File) => {
        if (!file) return;
        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('type', docType);
        try {
            await api.post('/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            fetchPersonalDocs();
            setMessage({ type: 'success', text: 'Document uploaded successfully!' });
        } catch (err) {
            let msg = 'Upload failed';
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || msg;
            }
            setMessage({ type: 'error', text: msg });
        } finally {
            setIsUploading(false);
            if (docFileRef.current) docFileRef.current.value = '';
        }
    };

    const handleDocDelete = async (docId: string, docName: string) => {
        if (!window.confirm(`Delete "${docName}"?`)) return;
        setDeletingDocId(docId);
        try {
            await api.delete(`/documents/${docId}`);
            setPersonalDocs(prev => prev.filter(d => d.id !== docId));
        } catch {
            setMessage({ type: 'error', text: 'Failed to delete document' });
        } finally {
            setDeletingDocId(null);
        }
    };

    const docTypeLabel = (type: string) => {
        const map: Record<string, string> = {
            ID: t('nationalId', { defaultValue: 'National ID' }),
            PASSPORT: t('passport', { defaultValue: 'Passport' }),
            CERTIFICATE: t('certificate', { defaultValue: 'Certificate' }),
            CONTRACT: t('contract', { defaultValue: 'Contract' }),
            CV: t('cv', { defaultValue: 'CV' }),
            OTHER: t('other', { defaultValue: 'Other' })
        };
        return map[type] || type;
    };

    const docTypeBadgeColor = (type: string) => {
        const map: Record<string, string> = {
            ID: 'bg-blue-50 text-blue-600',
            PASSPORT: 'bg-emerald-50 text-emerald-600',
            CERTIFICATE: 'bg-violet-50 text-violet-600',
            CONTRACT: 'bg-amber-50 text-amber-600',
            CV: 'bg-pink-50 text-pink-600',
            OTHER: 'bg-slate-100 text-slate-500'
        };
        return map[type] || 'bg-slate-100 text-slate-500';
    };

    if (!user) return <div className="p-8 dark:text-white">{t('loginToViewProfile', { defaultValue: 'Please log in to view your profile.' })}</div>;

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });
        try {
            const response = await api.post('/users/update-profile', {
                userId: user.id,
                ...profileForm
            });

            const updatedUser = {
                ...user,
                employee: {
                    ...user.employee,
                    ...response.data.employee
                }
            };
            localStorage.setItem('user', JSON.stringify(updatedUser));
            setUser(updatedUser);
            setIsEditingProfile(false);
            setMessage({ type: 'success', text: 'Profile updated successfully!' });
        } catch (error) {
            let msg = 'Failed to update profile';
            if (axios.isAxiosError(error)) {
                msg = error.response?.data?.message || msg;
            }
            setMessage({ type: 'error', text: msg });
        } finally {
            setLoading(false);
        }
    };

    const handleUpdatePassword = async (e: React.FormEvent) => {
        e.preventDefault();

        // 1. Validation
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setMessage({ type: 'error', text: 'Passwords do not match' });
            return;
        }

        if (passwordForm.newPassword.length < 6) {
            setMessage({ type: 'error', text: 'New password must be at least 6 characters' });
            return;
        }

        if (!user || !user.id) {
            setMessage({ type: 'error', text: 'User session invalid. Please log in again.' });
            return;
        }

        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            console.log("Submitting password update for user:", user.id);
            await api.post('/users/update-password', {
                userId: user.id,
                oldPassword: passwordForm.oldPassword,
                newPassword: passwordForm.newPassword
            });

            console.log("Password update successful");
            setIsUpdatingPassword(false);
            setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
            setMessage({ type: 'success', text: 'Password updated successfully!' });
        } catch (error) {
            console.error("Password update error:", error);
            let msg = 'Failed to update password';
            if (axios.isAxiosError(error)) {
                msg = error.response?.data?.message || msg;
            }
            setMessage({ type: 'error', text: msg });
        } finally {
            setLoading(false);
        }
    };

    const handlePhotoUpload = async (file: File) => {
        const formData = new FormData();
        formData.append('photo', file);
        formData.append('employeeId', employee?.id || '');

        setLoading(true);
        try {
            const response = await api.post('/employees/upload-photo', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const updatedUser: User = {
                ...user!,
                employee: { ...user!.employee!, photo: response.data.photo }
            };
            localStorage.setItem('user', JSON.stringify(updatedUser));
            setUser(updatedUser);
            setMessage({ type: 'success', text: 'Photo updated successfully!' });
        } catch {
            setMessage({ type: 'error', text: 'Failed to upload photo' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-12 transition-colors duration-300">
            {/* Message Toast */}
            {message.text && (
                <div className={`fixed top-24 right-8 z-50 p-4 rounded-2xl shadow-2xl animate-in slide-in-from-right duration-300 border ${message.type === 'success' ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/40 dark:border-blue-800 dark:text-blue-300' : 'bg-slate-50 border-slate-200 text-slate-700 dark:bg-slate-800/80 dark:border-slate-700 dark:text-slate-300'
                    }`}>
                    <div className="flex items-center gap-3">
                        {message.type === 'success' ? <CheckCircle2 size={20} /> : <X size={20} />}
                        <p className="font-bold">{message.text}</p>
                    </div>
                </div>
            )}

            {/* Header / Cover Area */}
            <div className="relative">
                <div className="h-48 bg-gradient-to-r from-premium-blue to-premium-accent rounded-3xl shadow-lg"></div>
                <div className="absolute -bottom-16 left-8 flex items-end space-x-6">
                    <div className="relative group">
                        <div className="w-32 h-32 bg-white dark:bg-slate-800 rounded-3xl p-1 shadow-xl">
                            <div className="w-full h-full bg-slate-100 dark:bg-slate-700 rounded-2xl flex items-center justify-center overflow-hidden border-2 border-white dark:border-slate-800">
                                {employee?.photo ? (
                                    <img src={`${API_BASE_URL}${employee.photo}`} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                    <UserIcon size={64} className="text-slate-300 dark:text-slate-500" />
                                )}
                            </div>
                        </div>
                        <input
                            type="file"
                            id="photo-upload"
                            className="hidden"
                            accept="image/*"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handlePhotoUpload(file);
                            }}
                        />
                        <button
                            onClick={() => document.getElementById('photo-upload')?.click()}
                            className="absolute bottom-2 right-2 p-2 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-100 dark:border-slate-700 text-slate-400 hover:text-premium-accent transition-all opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100"
                        >
                            <Camera size={16} />
                        </button>
                    </div>
                    <div className="pb-4">
                        <h2 className="text-3xl font-bold text-white drop-shadow-sm">
                            {employee ? `${employee.firstName} ${employee.lastName}` : user?.email?.split('@')[0]}
                        </h2>
                        <div className="flex items-center space-x-3 mt-1">
                            <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-bold text-white uppercase tracking-widest border border-white/20">
                                {user.role}
                            </span>
                            {employee && (
                                <span className="text-blue-100 text-sm font-medium flex items-center gap-1">
                                    <Briefcase size={14} />
                                    {employee.position} • {employee.department} {employee.coordination && `• ${employee.coordination}`}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-20 pt-8">
                {/* Left Column - Contact Details */}
                <div className="space-y-6">
                    <div className="premium-card p-6 space-y-6">
                        <div className="flex justify-between items-center">
                            <h3 className="font-bold text-premium-blue dark:text-white flex items-center gap-2">
                                <Shield size={18} className="text-premium-accent" />
                                {t('identityDetails', { defaultValue: 'Identity Details' })}
                            </h3>
                            {!isEditingProfile && (
                                <button
                                    onClick={() => setIsEditingProfile(true)}
                                    className="text-xs font-bold text-premium-accent hover:underline"
                                >
                                    {t('edit', { defaultValue: 'Edit' })}
                                </button>
                            )}
                        </div>

                        {isEditingProfile ? (
                            <form onSubmit={handleUpdateProfile} className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase">First Name</label>
                                    <input
                                        type="text"
                                        value={profileForm.firstName}
                                        onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                                        className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl text-sm"
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase">Last Name</label>
                                    <input
                                        type="text"
                                        value={profileForm.lastName}
                                        onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                                        className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl text-sm"
                                        required
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase">Coordination / Service</label>
                                    <input
                                        type="text"
                                        value={profileForm.coordination}
                                        onChange={(e) => setProfileForm({ ...profileForm, coordination: e.target.value })}
                                        className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl text-sm"
                                        placeholder="Service or Team Name"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase">Phone Number</label>
                                    <input
                                        type="text"
                                        value={profileForm.phone}
                                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                                        className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl text-sm"
                                    />
                                </div>
                                <div className="flex gap-2 pt-2">
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="flex-1 py-2 bg-premium-accent text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
                                    >
                                        {loading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                        Save Changes
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsEditingProfile(false)}
                                        className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-bold rounded-xl"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex items-center space-x-4">
                                    <div className="w-10 h-10 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-400">
                                        <Mail size={18} />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Personal Email</p>
                                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{user.email}</p>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-4">
                                    <div className="w-10 h-10 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-400">
                                        <MapPin size={18} />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Coordination</p>
                                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{employee?.coordination || 'Not assigned'}</p>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-4">
                                    <div className="w-10 h-10 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-400">
                                        <Phone size={18} />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Phone Number</p>
                                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{employee?.phone || 'Not provided'}</p>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-4">
                                    <div className="w-10 h-10 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-400">
                                        <MapPin size={18} />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Office Location</p>
                                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">DGTCP HQ • N'Djamena</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsEditingProfile(true)}
                                    className="w-full py-3 bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold text-xs rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all border border-slate-100 dark:border-slate-700"
                                >
                                    Edit Contact Information
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="premium-card p-6 space-y-4">
                        <h3 className="font-bold text-premium-blue dark:text-white">Professional Status</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center bg-blue-50 dark:bg-blue-900/20 p-3 rounded-xl border border-blue-100 dark:border-blue-800/30">
                                <span className="text-xs font-bold text-blue-700 dark:text-blue-400 uppercase">Status</span>
                                <span className="px-2 py-0.5 bg-blue-600 text-white text-[10px] font-bold rounded-lg uppercase tracking-wider">Active</span>
                            </div>
                            <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Contract</span>
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Full-time</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column - Tabs & Content */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex space-x-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl w-fit">
                        {['overview', 'attendance', 'documents', 'settings'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all uppercase tracking-wider ${activeTab === tab
                                    ? 'bg-white dark:bg-slate-700 text-premium-accent shadow-sm'
                                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                                    }`}
                            >
                                {tab === 'documents' ? t('myDocsTab', { defaultValue: '📄 My Docs' }) : t(tab)}
                            </button>
                        ))}
                    </div>

                    {activeTab === 'overview' && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="premium-card p-6 space-y-4">
                                    <div className="flex items-center space-x-3 text-premium-blue dark:text-white">
                                        <Calendar size={20} className="text-premium-accent" />
                                        <h4 className="font-bold">Hiring Timeline</h4>
                                    </div>
                                    <div className="space-y-3">
                                        <p className="text-sm font-medium text-slate-500">Joined the Treasury on</p>
                                        <p className="text-xl font-bold text-premium-blue dark:text-white">
                                            {employee?.hireDate ? new Date(employee.hireDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '---'}
                                        </p>
                                    </div>
                                </div>
                                <div className="premium-card p-6 space-y-4">
                                    <div className="flex items-center space-x-3 text-premium-blue dark:text-white">
                                        <CheckCircle2 size={20} className="text-premium-accent" />
                                        <h4 className="font-bold">Total Work Tenure</h4>
                                    </div>
                                    <div className="space-y-3">
                                        <p className="text-sm font-medium text-slate-500">Service duration</p>
                                        <p className="text-xl font-bold text-premium-blue dark:text-white">
                                            {employee?.hireDate ? Math.floor((new Date().getTime() - new Date(employee.hireDate).getTime()) / (1000 * 60 * 60 * 24 * 365)) : 0} Years Active
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="premium-card p-8 mt-6 overflow-hidden relative">
                                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                                    <Lock size={120} />
                                </div>
                                <h4 className="font-bold text-premium-blue dark:text-white mb-6 flex items-center gap-2">
                                    <Shield size={20} className="text-blue-600" />
                                    Account Security
                                </h4>

                                {isUpdatingPassword ? (
                                    <form onSubmit={handleUpdatePassword} className="space-y-6 max-w-md">
                                        <div className="space-y-4">
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Current Password</label>
                                                <input
                                                    type="password"
                                                    placeholder="Enter current password"
                                                    value={passwordForm.oldPassword}
                                                    onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-rose-500/20"
                                                    required
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">New Password</label>
                                                <input
                                                    type="password"
                                                    placeholder="Enter new password"
                                                    value={passwordForm.newPassword}
                                                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-rose-500/20"
                                                    required
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Confirm New Password</label>
                                                <input
                                                    type="password"
                                                    placeholder="Confirm new password"
                                                    value={passwordForm.confirmPassword}
                                                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-rose-500/20"
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="flex gap-3">
                                            <button
                                                type="submit"
                                                disabled={loading}
                                                className="flex-1 py-3 bg-blue-900 text-white font-bold rounded-xl shadow-lg shadow-blue-200 dark:shadow-blue-900/20 flex items-center justify-center gap-2"
                                            >
                                                {loading ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
                                                Update Password
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setIsUpdatingPassword(false)}
                                                className="px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold rounded-xl"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-4">
                                            <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center text-blue-600">
                                                <Clock size={24} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Password Security</p>
                                                <p className="text-xs text-slate-400">Manage your account access and credentials.</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setIsUpdatingPassword(true)}
                                            className="px-6 py-3 bg-blue-900 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-100 dark:shadow-blue-900/20 hover:bg-black transition-all"
                                        >
                                            Update Password
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'settings' && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 space-y-6">
                            <div className="premium-card p-8">
                                <h4 className="font-bold text-premium-blue dark:text-white mb-6 flex items-center gap-2">
                                    <SettingsIcon size={20} className="text-premium-accent" />
                                    General Preferences
                                </h4>

                                <div className="space-y-6">
                                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                                        <div className="flex items-center gap-4">
                                            <div className={`p-3 rounded-xl ${theme === 'dark' ? 'bg-slate-700 text-amber-400' : 'bg-white text-slate-600 shadow-sm'}`}>
                                                {theme === 'dark' ? <Moon size={24} /> : <Sun size={24} />}
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-700 dark:text-white">Dark Mode Appearance</p>
                                                <p className="text-sm text-slate-400">Toggle between light and dark system themes.</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={toggleTheme}
                                            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-300 focus:outline-none ${theme === 'dark' ? 'bg-premium-accent' : 'bg-slate-300'}`}
                                        >
                                            <span
                                                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-300 ${theme === 'dark' ? 'translate-x-6' : 'translate-x-1'}`}
                                            />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl opacity-50">
                                        <div className="flex items-center gap-4">
                                            <div className="p-3 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl">
                                                <Bell size={24} />
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-700 dark:text-white">Email Notifications</p>
                                                <p className="text-sm text-slate-400">Receive system updates via email.</p>
                                            </div>
                                        </div>
                                        <div className="text-[10px] font-bold text-slate-400 border border-slate-200 dark:border-slate-600 px-2 py-1 rounded-md">COMING SOON</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'attendance' && (
                        <div className="premium-card p-8 animate-in fade-in slide-in-from-bottom-4 duration-300 text-center">
                            <Clock size={48} className="mx-auto text-slate-200 dark:text-slate-700 mb-4" />
                            <p className="text-slate-500 dark:text-slate-400">View your detailed attendance history in the <a href="/attendance" className="text-premium-accent font-bold hover:underline">Attendance Module</a>.</p>
                        </div>
                    )}

                    {activeTab === 'documents' && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 space-y-5">
                            <div className="premium-card p-6">
                                <h4 className="font-bold text-premium-blue dark:text-white mb-4 flex items-center gap-2">
                                    <FileBadge size={20} className="text-premium-accent" />
                                    My Personal Documents
                                </h4>
                                <p className="text-xs text-slate-400 mb-5">Upload your official identification documents. HR will be able to view these in your employee profile.</p>

                                {/* Upload Section */}
                                <div className="flex gap-3 mb-6">
                                    <select
                                        value={docType}
                                        onChange={e => setDocType(e.target.value)}
                                        className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm outline-none font-medium"
                                    >
                                        <option value="ID">National ID</option>
                                        <option value="PASSPORT">Passport</option>
                                        <option value="CERTIFICATE">Certificate</option>
                                        <option value="CONTRACT">Contract</option>
                                        <option value="CV">CV / Resume</option>
                                        <option value="OTHER">Other</option>
                                    </select>
                                    <label
                                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all cursor-pointer border-2 border-dashed ${isUploading
                                            ? 'border-premium-accent/40 bg-premium-accent/5 text-premium-accent'
                                            : 'border-slate-200 hover:border-premium-accent text-slate-400 hover:text-premium-accent'
                                            }`}
                                    >
                                        {isUploading ? (
                                            <><Loader2 size={16} className="animate-spin" /> Uploading...</>
                                        ) : (
                                            <><Upload size={16} /> Click to upload file</>
                                        )}
                                        <input
                                            ref={docFileRef}
                                            type="file"
                                            className="hidden"
                                            disabled={isUploading}
                                            onChange={e => {
                                                const file = e.target.files?.[0];
                                                if (file) handleDocUpload(file);
                                            }}
                                        />
                                    </label>
                                </div>

                                {/* Fetch trigger */}
                                {personalDocs.length === 0 && !docsLoading && (
                                    <button
                                        onClick={fetchPersonalDocs}
                                        className="w-full py-3 bg-slate-50 dark:bg-slate-800 text-slate-500 text-sm font-bold rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all mb-4"
                                    >
                                        Load My Documents
                                    </button>
                                )}

                                {/* Loading */}
                                {docsLoading && (
                                    <div className="text-center py-8">
                                        <Loader2 size={32} className="mx-auto animate-spin text-premium-accent" />
                                    </div>
                                )}

                                {/* Documents List */}
                                {!docsLoading && personalDocs.length > 0 && (
                                    <div className="space-y-3">
                                        {personalDocs.map(doc => (
                                            <div key={doc.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 group">
                                                <div className="flex items-center gap-4">
                                                    <div className="p-2.5 bg-white dark:bg-slate-700 rounded-xl text-premium-accent shadow-sm">
                                                        <FileText size={18} />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-sm text-premium-blue dark:text-white truncate max-w-[200px]">{doc.name}</p>
                                                        <p className="text-[10px] text-slate-400 mt-0.5">
                                                            {new Date(doc.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                        </p>
                                                    </div>
                                                    <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${docTypeBadgeColor(doc.type)}`}>
                                                        {docTypeLabel(doc.type)}
                                                    </span>
                                                </div>
                                                <div className="flex gap-1">
                                                    <a
                                                        href={`${API_BASE_URL}${doc.url}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-2 bg-white dark:bg-slate-700 text-slate-400 rounded-lg hover:bg-premium-accent hover:text-white transition-all"
                                                    >
                                                        <Eye size={14} />
                                                    </a>
                                                    <a
                                                        href={`${API_BASE_URL}${doc.url}`}
                                                        download={doc.name}
                                                        className="p-2 bg-white dark:bg-slate-700 text-slate-400 rounded-lg hover:bg-premium-accent hover:text-white transition-all"
                                                    >
                                                        <Download size={14} />
                                                    </a>
                                                    <button
                                                        onClick={() => handleDocDelete(doc.id, doc.name)}
                                                        disabled={deletingDocId === doc.id}
                                                        className="p-2 bg-white dark:bg-slate-700 text-slate-400 rounded-lg hover:bg-red-500 hover:text-white transition-all disabled:opacity-50"
                                                    >
                                                        {deletingDocId === doc.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {!docsLoading && personalDocs.length === 0 && (
                                    <div className="text-center py-8 text-slate-400">
                                        <FileText size={40} className="mx-auto mb-3 text-slate-200" />
                                        <p className="font-medium text-sm">No documents uploaded yet</p>
                                        <p className="text-xs mt-1">Upload your ID, Passport, or Certificates above.</p>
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

export default Profile;
