import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { User, Mail, Building, Lock, Briefcase, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const Register = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        department: '',
        coordination: '',
        role: 'STAFF',
        password: '',
        confirmPassword: ''
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const departments = [
        t('dept_Treasury', { defaultValue: 'Treasury' }),
        t('dept_HR', { defaultValue: 'Human Resources' }),
        t('dept_Finance', { defaultValue: 'Finance' }),
        t('dept_Operations', { defaultValue: 'Operations' }),
        t('dept_IT', { defaultValue: 'IT' }),
        t('dept_Legal', { defaultValue: 'Legal' }),
        t('dept_Admin', { defaultValue: 'Administration' })
    ];

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError(t('passwordsDontMatch', { defaultValue: "Passwords don't match" }));
            setIsLoading(false);
            return;
        }

        try {
            await api.post('/auth/register', {
                fullName: formData.fullName,
                email: formData.email,
                department: formData.department,
                coordination: formData.coordination,
                role: formData.role,
                password: formData.password
            });
            navigate('/login');
        } catch (err) {
            let msg = t('registrationFailed', { defaultValue: 'Registration failed. Please try again.' });
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || err.response?.data?.error || msg;
            }
            setError(msg);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-premium-blue flex flex-col items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-8 my-8">
                <div className="flex items-center mb-6">
                    <Link to="/login" className="text-gray-500 hover:text-gray-700 mr-4">
                        ←
                    </Link>
                    <h2 className="text-2xl font-semibold text-gray-800">{t('createAccount')}</h2>
                </div>

                {error && (
                    <div className="bg-blue-50 text-blue-600 border border-blue-100 p-3 rounded-lg mb-4 text-sm font-medium">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('fullName', { defaultValue: 'Full Name' })}</label>
                        <div className="relative">
                            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="text"
                                name="fullName"
                                value={formData.fullName}
                                onChange={handleChange}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-premium-accent focus:border-transparent outline-none"
                                placeholder={t('enterFullName', { defaultValue: 'Enter your full name' })}
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('emailAddress')}</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-premium-accent focus:border-transparent outline-none"
                                placeholder={t('enterEmail', { defaultValue: 'Enter your email' })}
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('department')}</label>
                        <div className="relative">
                            <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <select
                                name="department"
                                value={formData.department}
                                onChange={handleChange}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-premium-accent focus:border-transparent outline-none appearance-none bg-white font-medium"
                                required
                            >
                                <option value="">{t('selectDepartment', { defaultValue: 'Select department' })}</option>
                                {departments.map(dept => (
                                    <option key={dept} value={dept}>{dept}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('coordination', { defaultValue: 'Coordination / Service' })}</label>
                        <div className="relative">
                            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="text"
                                name="coordination"
                                value={formData.coordination}
                                onChange={handleChange}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-premium-accent focus:border-transparent outline-none"
                                placeholder={t('enterCoordination', { defaultValue: 'Enter your coordination or service' })}
                            />
                        </div>
                    </div>



                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('role', { defaultValue: 'Role' })}</label>
                        <div className="relative">
                            <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <select
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-premium-accent focus:border-transparent outline-none appearance-none bg-white font-medium"
                            >
                                <option value="STAFF">{t('staff')}</option>
                                <option value="SUPERVISOR">{t('supervisor')}</option>
                                <option value="IT_ASSISTANCE">{t('itAssistance')}</option>
                                <option value="HR">{t('hrOfficer')}</option>
                                <option value="ADMIN">{t('admin')}</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('createPassword', { defaultValue: 'Create Password' })}</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-premium-accent focus:border-transparent outline-none"
                                placeholder={t('enterPassword', { defaultValue: 'Enter password' })}
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="password"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-premium-accent focus:border-transparent outline-none"
                                placeholder={t('confirmPassword')}
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-premium-accent text-white py-2 rounded-lg font-medium hover:bg-blue-600 transition-colors disabled:opacity-50 mt-6"
                    >
                        {isLoading ? t('creatingAccount', { defaultValue: 'Creating Account...' }) : t('createAccount')}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Register;
