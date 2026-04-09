import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Mail, Lock, Shield, User, Loader2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from 'react-i18next';

const Login = () => {
    const navigate = useNavigate();
    const { login: authLogin } = useAuth();
    const { t } = useTranslation();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        role: 'STAFF'
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const response = await axios.post('http://localhost:5000/api/auth/login', formData);
            authLogin(response.data.token, response.data.user);
            navigate('/');
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(err.response?.data?.message || t('loginFailed', { defaultValue: 'Login failed. Please try again.' }));
            } else {
                setError(t('unexpectedError', { defaultValue: 'An unexpected error occurred.' }));
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen relative flex flex-col items-center justify-center p-4 overflow-hidden font-outfit">
            {/* Background Image with Premium Overlay */}
            <div
                className="absolute inset-0 z-0 scale-110 animate-slow-zoom"
                style={{
                    backgroundImage: "url('/assets/dgtcip-building.jpg')",
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    filter: 'grayscale(30%) brightness(0.6)'
                }}
            />
            <div className="absolute inset-0 bg-gradient-to-br from-premium-blue/90 via-premium-blue/70 to-[#002B5B]/90 z-10" />

            {/* Login Content */}
            <div className="relative z-20 w-full flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="mb-8 text-center">
                    <div className="bg-white/20 backdrop-blur-md p-4 rounded-3xl inline-block mb-4 shadow-xl border border-white/20">
                        <Shield className="w-10 h-10 text-white fill-white/10" />
                    </div>
                    <h1 className="text-white text-3xl font-black tracking-tight">{t('systemTitle', { defaultValue: 'DGTCP Personnel System' })}</h1>
                    <p className="text-blue-100/80 font-medium">{t('departmentTitle', { defaultValue: 'Treasury Department of Chad' })}</p>
                </div>

                <div className="bg-white/95 backdrop-blur-sm rounded-[2rem] shadow-2xl w-full max-w-md p-10 border border-white/20">
                    <div className="mb-8">
                        <h2 className="text-3xl font-extrabold text-[#002B5B]">{t('signIn')}</h2>
                        <div className="h-1 w-12 bg-premium-accent rounded-full mt-2" />
                    </div>

                    {error && (
                        <div className="bg-rose-50 text-rose-600 border border-rose-100 p-4 rounded-2xl mb-6 text-sm font-bold flex items-center gap-2">
                            <Shield className="w-4 h-4" />
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest ml-1">{t('email')}</label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-focus-within:text-premium-accent w-5 h-5 transition-colors" />
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-premium-accent/10 focus:border-premium-accent focus:bg-white outline-none transition-all font-semibold text-slate-700"
                                    placeholder={t('email')}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest ml-1">{t('password')}</label>
                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-focus-within:text-premium-accent w-5 h-5 transition-colors" />
                                <input
                                    type="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-premium-accent/10 focus:border-premium-accent focus:bg-white outline-none transition-all font-semibold text-slate-700"
                                    placeholder={t('password')}
                                    required
                                />
                            </div>
                            <div className="flex justify-end pr-1">
                                <Link to="/forgot-password" className="text-xs font-bold text-premium-accent hover:text-blue-700 transition-colors">
                                    {t('forgotPassword')}
                                </Link>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest ml-1">{t('loginAs')}</label>
                            <div className="relative group">
                                <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-focus-within:text-premium-accent w-5 h-5 transition-colors" />
                                <select
                                    name="role"
                                    value={formData.role}
                                    onChange={handleChange}
                                    className="w-full pl-12 pr-10 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-premium-accent/10 focus:border-premium-accent focus:bg-white outline-none transition-all appearance-none cursor-pointer font-semibold text-slate-700"
                                >
                                    <option value="STAFF">{t('staff')}</option>
                                    <option value="SUPERVISOR">{t('supervisor')}</option>
                                    <option value="IT_ASSISTANCE">{t('itAssistance')}</option>
                                    <option value="HR">{t('hrOfficer')}</option>
                                    <option value="ADMIN">{t('admin')}</option>
                                </select>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-[#002B5B] text-white py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-black shadow-xl shadow-blue-900/10 active:scale-[0.98] transition-all disabled:opacity-50 mt-4 flex items-center justify-center gap-2 group"
                        >
                            {isLoading ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <>
                                    <span>{t('signIn')}</span>
                                    <Shield className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-10 text-center text-sm font-semibold text-slate-500">
                        {t('dontHaveAccount')}{' '}
                        <Link to="/register" className="text-premium-accent hover:underline font-black outline-none">
                            {t('createAccount')}
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
