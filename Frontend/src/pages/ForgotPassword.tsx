import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Mail, Lock, Shield, Key, ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ForgotPassword = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1: Email, 2: Code & New Password
    const [email, setEmail] = useState('');
    const [formData, setFormData] = useState({
        code: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleRequestReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setMessage('');

        try {
            const response = await axios.post('http://localhost:5000/api/auth/forgot-password', { email });
            setMessage(response.data.message);
            setStep(2);
            // Auto-fill debug code for user test
            if (response.data.debugCode) {
                setFormData(prev => ({ ...prev, code: response.data.debugCode }));
            }
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(err.response?.data?.message || t('requestResetFailed', { defaultValue: 'Something went wrong. Please try again.' }));
            } else {
                setError(t('unexpectedError', { defaultValue: 'An unexpected error occurred.' }));
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.newPassword !== formData.confirmPassword) {
            setError(t('passwordsDontMatch', { defaultValue: "Passwords don't match" }));
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            await axios.post('http://localhost:5000/api/auth/reset-password', {
                email,
                code: formData.code,
                newPassword: formData.newPassword
            });
            setMessage(t('passwordResetSuccess', { defaultValue: 'Password reset successful! Redirecting to login...' }));
            setTimeout(() => navigate('/login'), 2000);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(err.response?.data?.message || t('resetFailed', { defaultValue: 'Reset failed. Please try again.' }));
            } else {
                setError(t('unexpectedError', { defaultValue: 'An unexpected error occurred.' }));
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-premium-blue flex flex-col items-center justify-center p-4">
            <div className="mb-8 text-center">
                <div className="bg-white p-3 rounded-full inline-block mb-4">
                    <Shield className="w-8 h-8 text-premium-blue" />
                </div>
                <h1 className="text-white text-2xl font-bold">{t('systemTitle', { defaultValue: 'DGTCP Personnel System' })}</h1>
                <p className="text-blue-200">{t('departmentTitle', { defaultValue: 'Treasury Department of Chad' })}</p>
            </div>

            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-8">
                <div className="flex items-center mb-6">
                    <Link to="/login" className="text-gray-500 hover:text-gray-800 mr-4 transition-colors">
                        <ArrowLeft size={20} />
                    </Link>
                    <h2 className="text-2xl font-semibold text-gray-800">{t('resetPassword', { defaultValue: 'Reset Password' })}</h2>
                </div>

                {message && (
                    <div className="bg-blue-50 text-blue-600 p-3 rounded-lg mb-4 text-sm border border-blue-100 font-medium">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="bg-rose-50 text-rose-600 p-3 rounded-lg mb-4 text-sm border border-rose-100 font-medium font-inter">
                        {error}
                    </div>
                )}



                {step === 1 ? (
                    <form onSubmit={handleRequestReset} className="space-y-4">
                        <p className="text-gray-600 text-sm mb-4">
                            {t('enterEmailForReset', { defaultValue: "Enter your email address and we'll send you a code to reset your password." })}
                        </p>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">{t('emailAddress', { defaultValue: 'Email Address' })}</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-premium-accent focus:border-transparent outline-none"
                                    placeholder={t('email')}
                                    required
                                />
                            </div>
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-premium-accent text-white py-2 rounded-lg font-medium hover:bg-blue-600 transition-all disabled:opacity-50 mt-4 shadow-md active:scale-[0.98]"
                        >
                            {isLoading ? t('sending', { defaultValue: 'Sending...' }) : t('sendResetCode', { defaultValue: 'Send Reset Code' })}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleResetPassword} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">{t('resetCode', { defaultValue: 'Reset Code' })}</label>
                            <div className="relative">
                                <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                    type="text"
                                    value={formData.code}
                                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-premium-accent focus:border-transparent outline-none"
                                    placeholder={t('enter6DigitCode', { defaultValue: 'Enter 6-digit code' })}
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">{t('newPasswordLabel', { defaultValue: 'New Password' })}</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                    type="password"
                                    value={formData.newPassword}
                                    onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-premium-accent focus:border-transparent outline-none"
                                    placeholder={t('enterNewPassword', { defaultValue: 'Enter new password' })}
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">{t('confirmNewPasswordLabel', { defaultValue: 'Confirm New Password' })}</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                    type="password"
                                    value={formData.confirmPassword}
                                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-premium-accent focus:border-transparent outline-none"
                                    placeholder={t('confirmNewPassword', { defaultValue: 'Confirm new password' })}
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-premium-accent text-white py-2 rounded-lg font-medium hover:bg-blue-600 transition-all disabled:opacity-50 mt-4 shadow-md active:scale-[0.98]"
                        >
                            {isLoading ? t('resetting', { defaultValue: 'Resetting...' }) : t('updatePassword', { defaultValue: 'Update Password' })}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default ForgotPassword;
