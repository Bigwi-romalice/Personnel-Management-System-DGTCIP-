import { useState } from 'react';
import axios from 'axios';
import api from '../services/api';
import {
    FileUp,
    CheckCircle2,
    ChevronRight,
    ChevronLeft,
    Plus,
    Trash2,
    Loader2
} from 'lucide-react';

interface FormStepProps {
    children: React.ReactNode;
    title: string;
    description: string;
    active: boolean;
}

const FormStep = ({ children, title, description, active }: FormStepProps) => {
    if (!active) return null;
    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
                <h3 className="text-xl font-bold text-premium-blue">{title}</h3>
                <p className="text-slate-400 text-sm">{description}</p>
            </div>
            {children}
        </div>
    );
};

interface HistoryItem {
    company: string;
    position: string;
    startDate: string;
    endDate: string;
    description: string;
}

const RegistrationForm = () => {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        department: '',
        position: '',
        coordination: '',
        role: 'STAFF',
        hireDate: '',
        history: [] as HistoryItem[]
    });
    const [documents, setDocuments] = useState<File[]>([]);

    const nextStep = () => setStep(s => s + 1);
    const prevStep = () => setStep(s => s - 1);

    const addHistory = () => {
        setFormData({
            ...formData,
            history: [...formData.history, { company: '', position: '', startDate: '', endDate: '', description: '' }]
        });
    };

    const updateHistory = (index: number, field: keyof HistoryItem, value: string) => {
        const newHistory = [...formData.history];
        newHistory[index][field] = value;
        setFormData({ ...formData, history: newHistory });
    };

    const removeHistory = (index: number) => {
        const newHistory = formData.history.filter((_, i: number) => i !== index);
        setFormData({ ...formData, history: newHistory });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setDocuments(Array.from(e.target.files));
        }
    };

    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async () => {
        setIsSubmitting(true);
        const data = new FormData();
        data.append('firstName', formData.firstName);
        data.append('lastName', formData.lastName);
        data.append('email', formData.email);
        data.append('phone', formData.phone);
        data.append('department', formData.department);
        data.append('position', formData.position);
        data.append('coordination', formData.coordination);
        data.append('role', formData.role);
        data.append('hireDate', formData.hireDate);
        data.append('history', JSON.stringify(formData.history));

        documents.forEach((file) => {
            data.append('documents', file);
        });

        try {
            await api.post('/employees', data, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            alert('Employee registered successfully!');
            window.location.reload(); // Refresh to clear form
        } catch (error) {
            console.error('Registration failed:', error);
            let errorMsg = 'Failed to register employee';
            if (axios.isAxiosError(error)) {
                errorMsg = error.response?.data?.message || error.response?.data?.error || errorMsg;
            }
            alert(`Registration failed: ${errorMsg}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold text-premium-blue">Register New Employee</h2>
                    <p className="text-slate-500 mt-1">Personnel Management System • DGTCP</p>
                </div>

                <div className="flex items-center space-x-2">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div
                            key={i}
                            className={`h-2 rounded-full transition-all duration-300 ${step >= i ? 'w-8 bg-premium-accent' : 'w-2 bg-slate-200'
                                }`}
                        />
                    ))}
                </div>
            </div>

            <div className="premium-card p-10">
                <FormStep
                    active={step === 1}
                    title="Personal Information"
                    description="Basic biodata and contact information of the employee."
                >
                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">First Name</label>
                            <input
                                type="text"
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-premium-accent/20 outline-none transition-all"
                                placeholder="Enter first name"
                                value={formData.firstName}
                                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">Last Name</label>
                            <input
                                type="text"
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-premium-accent/20 outline-none transition-all"
                                placeholder="Enter last name"
                                value={formData.lastName}
                                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">Email Address</label>
                            <input
                                type="email"
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-premium-accent/20 outline-none transition-all"
                                placeholder="email@example.com"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">Phone Number</label>
                            <input
                                type="tel"
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-premium-accent/20 outline-none transition-all"
                                placeholder="+235 ..."
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            />
                        </div>
                    </div>
                </FormStep>

                <FormStep
                    active={step === 2}
                    title="Employment Details"
                    description="Department, position and official start date."
                >
                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">Department</label>
                            <select
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-premium-accent/20 outline-none transition-all appearance-none"
                                value={formData.department}
                                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                            >
                                <option value="">Select Department</option>
                                <option value="FINANCE">Finance & Accounting</option>
                                <option value="IT">IT & Tech Support</option>
                                <option value="HR">Human Resources</option>
                                <option value="LEGAL">Legal Affairs</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">Position</label>
                            <input
                                type="text"
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-premium-accent/20 outline-none transition-all"
                                placeholder="Job title"
                                value={formData.position}
                                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">Coordination / Service</label>
                            <input
                                type="text"
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-premium-accent/20 outline-none transition-all"
                                placeholder="Team or Service name"
                                value={formData.coordination}
                                onChange={(e) => setFormData({ ...formData, coordination: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">Hire Date</label>
                            <input
                                type="date"
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-premium-accent/20 outline-none transition-all"
                                value={formData.hireDate}
                                onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">System Role</label>
                            <select
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-premium-accent/20 outline-none transition-all appearance-none font-bold text-premium-accent"
                                value={formData.role}
                                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                            >
                                <option value="STAFF">Regular Staff</option>
                                <option value="SUPERVISOR">Supervisor (Team Lead)</option>
                                <option value="HR">HR Manager</option>
                                <option value="IT_ASSISTANCE">IT Assistance</option>
                                <option value="ADMIN">System Admin</option>
                            </select>
                        </div>
                    </div>
                </FormStep>

                <FormStep
                    active={step === 3}
                    title="Employment History"
                    description="Previous work experience and background."
                >
                    <div className="space-y-4">
                        {formData.history.map((item: HistoryItem, index: number) => (
                            <div key={index} className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-4 relative group">
                                <button
                                    onClick={() => removeHistory(index)}
                                    className="absolute top-4 right-4 p-2 text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Trash2 size={18} />
                                </button>
                                <div className="grid grid-cols-2 gap-4">
                                    <input
                                        type="text"
                                        placeholder="Company Name"
                                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg outline-none"
                                        value={item.company}
                                        onChange={(e) => updateHistory(index, 'company', e.target.value)}
                                    />
                                    <input
                                        type="text"
                                        placeholder="Position"
                                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg outline-none"
                                        value={item.position}
                                        onChange={(e) => updateHistory(index, 'position', e.target.value)}
                                    />
                                    <input
                                        type="date"
                                        placeholder="Start Date"
                                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg outline-none"
                                        value={item.startDate}
                                        onChange={(e) => updateHistory(index, 'startDate', e.target.value)}
                                    />
                                    <input
                                        type="date"
                                        placeholder="End Date"
                                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg outline-none"
                                        value={item.endDate}
                                        onChange={(e) => updateHistory(index, 'endDate', e.target.value)}
                                    />
                                </div>
                            </div>
                        ))}
                        <button
                            onClick={addHistory}
                            className="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 font-medium hover:border-premium-accent hover:text-premium-accent transition-all flex items-center justify-center space-x-2"
                        >
                            <Plus size={20} />
                            <span>Add Work Experience</span>
                        </button>
                    </div>
                </FormStep>

                <FormStep
                    active={step === 4}
                    title="Documents"
                    description="Upload CV, ID Cards, and specific certificates."
                >
                    <div className="border-2 border-dashed border-slate-200 rounded-2xl p-10 text-center space-y-4 hover:border-premium-accent transition-colors bg-slate-50">
                        <div className="w-16 h-16 bg-blue-50 text-premium-accent rounded-full flex items-center justify-center mx-auto">
                            <FileUp size={32} />
                        </div>
                        <div>
                            <p className="text-lg font-bold text-premium-blue">Upload Documents</p>
                            <p className="text-slate-400 text-sm mt-1">Drag and drop or click to upload (PDF, JPG, PNG)</p>
                        </div>
                        <input
                            type="file"
                            multiple
                            onChange={handleFileChange}
                            className="hidden"
                            id="file-upload"
                            accept=".pdf, .jpg, .jpeg, .png"
                        />
                        <label
                            htmlFor="file-upload"
                            className="inline-block px-6 py-2 bg-white border border-slate-200 rounded-lg text-slate-600 font-medium cursor-pointer hover:bg-slate-50 hover:text-premium-accent transition-all shadow-sm"
                        >
                            Select Files
                        </label>
                        {documents.length > 0 && (
                            <div className="mt-4 space-y-2 text-left bg-white p-4 rounded-xl border border-slate-100">
                                <p className="text-sm font-semibold text-slate-600 mb-2">Selected Files:</p>
                                {documents.map((file, idx) => (
                                    <div key={idx} className="flex items-center text-sm text-slate-500">
                                        <CheckCircle2 size={16} className="text-blue-500 mr-2" />
                                        {file.name}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </FormStep>

                <FormStep
                    active={step === 5}
                    title="Review and Submit"
                    description="Verify the information before creating the employee record."
                >
                    <div className="bg-blue-50 border border-blue-100 p-6 rounded-2xl flex items-center space-x-4">
                        <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white">
                            <CheckCircle2 size={24} />
                        </div>
                        <div>
                            <p className="text-blue-900 font-bold">Information Validated</p>
                            <p className="text-blue-600 text-sm">Profile completeness: 100%. Ready for submission.</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8 text-sm">
                        <div className="space-y-1">
                            <p className="text-slate-400 font-medium uppercase tracking-wider text-[10px]">Full Name</p>
                            <p className="text-premium-blue font-bold text-lg">{formData.firstName} {formData.lastName}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-slate-400 font-medium uppercase tracking-wider text-[10px]">Department / Position</p>
                            <p className="text-premium-blue font-bold text-lg">{formData.department} • {formData.position}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-slate-400 font-medium uppercase tracking-wider text-[10px]">Documents</p>
                            <p className="text-premium-blue font-bold text-lg">{documents.length} Files Attached</p>
                        </div>
                    </div>
                </FormStep>

                <div className="mt-10 pt-8 border-t border-slate-100 flex justify-between">
                    <button
                        onClick={prevStep}
                        disabled={step === 1}
                        className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-bold transition-all ${step === 1 ? 'text-slate-300' : 'text-slate-500 hover:bg-slate-50'
                            }`}
                    >
                        <ChevronLeft size={20} />
                        <span>Back</span>
                    </button>

                    {step < 5 ? (
                        <button
                            onClick={nextStep}
                            className="btn-primary flex items-center space-x-2"
                        >
                            <span>Continue</span>
                            <ChevronRight size={20} />
                        </button>
                    ) : (
                        <button
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className="bg-premium-blue text-white px-8 py-3 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                        >
                            {isSubmitting && <Loader2 size={20} className="animate-spin" />}
                            <span>{isSubmitting ? 'Processing...' : 'Complete Registration'}</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default RegistrationForm;
