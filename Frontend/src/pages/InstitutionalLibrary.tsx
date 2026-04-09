import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import api, { API_BASE_URL } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import {
    Library,
    Upload,
    Search,
    Filter,
    Eye,
    Download,
    Trash2,
    Loader2,
    X,
    FileText,
    Image,
    Video,
    BookOpen,
    Scale,
    ShieldCheck,
    Package,
    Megaphone,
    FolderOpen
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const CATEGORIES = [
    { value: 'ALL', label: 'All Content', icon: Library, color: 'text-slate-500' },
    { value: 'ANNOUNCEMENT', label: 'Announcements', icon: Megaphone, color: 'text-amber-500' },
    { value: 'IMAGE', label: 'Images', icon: Image, color: 'text-pink-500' },
    { value: 'VIDEO', label: 'Videos', icon: Video, color: 'text-red-500' },
    { value: 'DOCUMENTARY', label: 'Documentaries', icon: BookOpen, color: 'text-indigo-500' },
    { value: 'TRAINING', label: 'Training Materials', icon: ShieldCheck, color: 'text-emerald-500' },
    { value: 'LAW_REGULATION', label: 'Laws & Regulations', icon: Scale, color: 'text-blue-600' },
    { value: 'INTERNAL_POLICY', label: 'Internal Policies', icon: Package, color: 'text-violet-500' },
    { value: 'OTHER', label: 'Other', icon: FileText, color: 'text-slate-400' },
];

const getCategoryInfo = (value: string) => CATEGORIES.find(c => c.value === value) || CATEGORIES[CATEGORIES.length - 1];

const getFileIcon = (fileType: string, category: string) => {
    if (category === 'IMAGE' || ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(fileType)) return Image;
    if (category === 'VIDEO' || ['.mp4', '.mov', '.avi', '.mkv'].includes(fileType)) return Video;
    return FileText;
};

interface InstitutionalDoc {
    id: string;
    title: string;
    description: string;
    category: string;
    url: string;
    fileType: string;
    createdAt: string;
}

const InstitutionalLibrary = () => {
    const { t } = useTranslation();
    const { user } = useAuth();
    const [docs, setDocs] = useState<InstitutionalDoc[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeCategory, setActiveCategory] = useState('ALL');
    const [searchQuery, setSearchQuery] = useState('');
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [uploadForm, setUploadForm] = useState({
        title: '',
        description: '',
        category: 'ANNOUNCEMENT',
        file: null as File | null
    });

    const isAuthoritative = user?.role === 'ADMIN' || user?.role === 'HR' || user?.role === 'SUPERVISOR';

    const fetchDocs = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get('/institutional');
            setDocs(res.data);
        } catch (err) {
            console.error('Error fetching institutional docs:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchDocs(); }, [fetchDocs]);

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!uploadForm.file) { alert('Please select a file.'); return; }
        if (!uploadForm.title.trim()) { alert('Please enter a title.'); return; }

        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', uploadForm.file);
        formData.append('title', uploadForm.title);
        formData.append('description', uploadForm.description);
        formData.append('category', uploadForm.category);

        try {
            await api.post('/institutional', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            setShowUploadModal(false);
            setUploadForm({ title: '', description: '', category: 'ANNOUNCEMENT', file: null });
            fetchDocs();
        } catch (err) {
            let msg = 'Upload failed.';
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || err.response?.data?.error || msg;
            }
            alert(msg);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDelete = async (id: string, title: string) => {
        if (!window.confirm(`Delete "${title}"?`)) return;
        setDeletingId(id);
        try {
            await api.delete(`/institutional/${id}`);
            setDocs(prev => prev.filter(d => d.id !== id));
        } catch (err) {
            let msg = 'Delete failed.';
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || err.response?.data?.error || msg;
            }
            alert(msg);
        } finally {
            setDeletingId(null);
        }
    };

    const filteredDocs = docs.filter(doc => {
        const matchCat = activeCategory === 'ALL' || doc.category === activeCategory;
        const matchSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (doc.description || '').toLowerCase().includes(searchQuery.toLowerCase());
        return matchCat && matchSearch;
    });

    const getCount = (cat: string) => cat === 'ALL' ? docs.length : docs.filter(d => d.category === cat).length;

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-bold text-premium-blue">{t('instLibrary', { defaultValue: 'Institutional Library' })}</h2>
                    <p className="text-slate-500 mt-1">{t('instLibrarySubtitle', { defaultValue: 'Central digital library for official DGTCP content' })}</p>
                </div>
                {isAuthoritative && (
                    <button
                        onClick={() => setShowUploadModal(true)}
                        className="btn-primary flex items-center space-x-2 shadow-lg shadow-premium-accent/25"
                    >
                        <Upload size={18} />
                        <span>{t('publishContent', { defaultValue: 'Publish Content' })}</span>
                    </button>
                )}
            </div>

            {/* Upload Modal */}
            {showUploadModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-300">
                        <div className="p-6 bg-gradient-to-r from-premium-blue to-premium-accent text-white flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <Library size={22} />
                                <h3 className="text-xl font-bold">{t('publishToLibrary', { defaultValue: 'Publish to Library' })}</h3>
                            </div>
                            <button onClick={() => setShowUploadModal(false)} className="text-white/60 hover:text-white">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleUpload} className="p-6 space-y-4">
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('modalTitle')} *</label>
                                <input
                                    required
                                    type="text"
                                    value={uploadForm.title}
                                    onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })}
                                    placeholder="e.g. Treasury Law No. 2024-01"
                                    className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm outline-none focus:ring-2 focus:ring-premium-accent/20"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('modalDescription')}</label>
                                <textarea
                                    rows={2}
                                    value={uploadForm.description}
                                    onChange={e => setUploadForm({ ...uploadForm, description: e.target.value })}
                                    placeholder="Brief description of content..."
                                    className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm outline-none focus:ring-2 focus:ring-premium-accent/20 resize-none"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('modalCategory')}</label>
                                <select
                                    value={uploadForm.category}
                                    onChange={e => setUploadForm({ ...uploadForm, category: e.target.value })}
                                    className="w-full px-4 py-3 bg-slate-50 rounded-xl text-sm outline-none appearance-none"
                                >
                                    {CATEGORIES.filter(c => c.value !== 'ALL').map(c => (
                                        <option key={c.value} value={c.value}>{t(`cat_${c.value}`, { defaultValue: c.label })}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('modalFile')}</label>
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`w-full p-6 border-2 border-dashed rounded-xl cursor-pointer transition-all text-center ${uploadForm.file ? 'border-premium-accent bg-premium-accent/5' : 'border-slate-200 hover:border-premium-accent'}`}
                                >
                                    {uploadForm.file ? (
                                        <div className="text-premium-accent font-bold text-sm">✓ {uploadForm.file.name}</div>
                                    ) : (
                                        <div className="text-slate-400 text-sm">Click to select file (PDF, image, video, etc.)</div>
                                    )}
                                </div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    className="hidden"
                                    onChange={e => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={isUploading}
                                className="w-full py-4 bg-premium-accent text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50"
                            >
                                {isUploading ? t('publishing', { defaultValue: 'Publishing...' }) : t('publishToLibrary')}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Category Sidebar */}
                <div className="lg:col-span-1">
                    <div className="premium-card p-5 space-y-1 sticky top-24">
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">{t('categories', { defaultValue: 'Categories' })}</h4>
                        {CATEGORIES.map(cat => {
                            const Icon = cat.icon;
                            const count = getCount(cat.value);
                            const isActive = activeCategory === cat.value;
                            return (
                                <button
                                    key={cat.value}
                                    onClick={() => setActiveCategory(cat.value)}
                                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive
                                        ? 'bg-premium-accent text-white shadow-md shadow-blue-500/20'
                                        : 'text-slate-500 hover:bg-slate-50'
                                        }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <Icon size={16} className={isActive ? 'text-white' : cat.color} />
                                        <span className="text-left leading-tight">{t(`cat_${cat.value}`, { defaultValue: cat.label })}</span>
                                    </div>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Main Content */}
                <div className="lg:col-span-3 space-y-6">
                    {/* Search Bar */}
                    <div className="premium-card p-4 flex items-center justify-between">
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                placeholder={t('searchPlaceholderLibrary', { defaultValue: 'Search by title or description...' })}
                                className="w-full pl-10 pr-4 py-2 bg-slate-50 rounded-xl text-sm outline-none focus:ring-2 focus:ring-premium-accent/20"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-3 ml-4">
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                <Filter size={14} />
                                <span>{filteredDocs.length} item{filteredDocs.length !== 1 ? 's' : ''}</span>
                            </div>
                            <button onClick={fetchDocs} className="text-sm font-bold text-premium-accent hover:underline">Refresh</button>
                        </div>
                    </div>

                    {/* Documents Grid */}
                    {loading ? (
                        <div className="p-24 text-center">
                            <Loader2 size={40} className="mx-auto animate-spin text-premium-accent mb-4" />
                            <p className="text-slate-400">Loading library...</p>
                        </div>
                    ) : filteredDocs.length === 0 ? (
                        <div className="premium-card p-20 text-center">
                            <FolderOpen size={52} className="mx-auto mb-4 text-slate-200" />
                            <p className="font-semibold text-slate-500">No content in this category</p>
                            {isAuthoritative && <p className="text-sm text-slate-400 mt-1">Click "Publish Content" to add the first document.</p>}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                            {filteredDocs.map(doc => {
                                const catInfo = getCategoryInfo(doc.category);
                                const FileIcon = getFileIcon(doc.fileType || '', doc.category);
                                return (
                                    <div key={doc.id} className="premium-card p-5 group hover:border-premium-accent/40 transition-all relative flex flex-col">
                                        {/* Image Preview or Category Badge */}
                                        {doc.category === 'IMAGE' || ['.jpg', '.jpeg', '.png', '.gif', '.webp'].some(ext => (doc.url || '').toLowerCase().endsWith(ext)) ? (
                                            <div className="w-full h-32 mb-4 rounded-xl overflow-hidden relative group-hover:opacity-90 transition-opacity">
                                                <img src={`${API_BASE_URL}${doc.url}`} alt={doc.title} className="w-full h-full object-cover" />
                                                <span className={`absolute top-2 right-2 text-[10px] font-black px-2 py-1 rounded-lg bg-black/50 text-white backdrop-blur-sm shadow-sm`}>
                                                    {catInfo.label}
                                                </span>
                                            </div>
                                        ) : (
                                            <div className="flex justify-between items-start mb-4">
                                                <div className={`p-3 rounded-xl bg-slate-50 ${catInfo.color} group-hover:bg-premium-accent/5 transition-colors`}>
                                                    <FileIcon size={22} />
                                                </div>
                                                <span className={`text-[10px] font-black tracking-widest uppercase px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg ${getCategoryInfo(doc.category).color}`}>
                                                    {t(`cat_${doc.category}`, { defaultValue: getCategoryInfo(doc.category).label })}
                                                </span>
                                            </div>
                                        )}

                                        {/* Title + Description */}
                                        <div className="flex-1 mb-4">
                                            <h5 className="font-bold text-premium-blue text-sm leading-snug line-clamp-2" title={doc.title}>
                                                {doc.title}
                                            </h5>
                                            {doc.description && (
                                                <p className="text-[10px] text-slate-400 line-clamp-2 mt-1 italic">
                                                    {doc.description || 'Official DGTCP Content'}
                                                </p>
                                            )}
                                            <div className="mt-3 flex items-center gap-2">
                                                <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${catInfo.color.replace('text-', 'bg-').concat('/10')} ${catInfo.color} border-current opacity-70`}>
                                                    {catInfo.label.toUpperCase()}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Footer */}
                                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                                            <span className="text-[10px] text-slate-400 font-medium">
                                                {new Date(doc.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                            </span>
                                            <div className="flex gap-1">
                                                <a
                                                    href={`${API_BASE_URL}${doc.url}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="p-2 bg-white dark:bg-slate-800 text-slate-400 rounded-lg hover:bg-premium-accent hover:text-white transition-all shadow-sm"
                                                    title="View Document"
                                                >
                                                    <Eye size={14} />
                                                </a>
                                                <a
                                                    href={`${API_BASE_URL}${doc.url}`}
                                                    download
                                                    className="p-2 bg-white dark:bg-slate-800 text-slate-400 rounded-lg hover:bg-emerald-500 hover:text-white transition-all shadow-sm"
                                                    title="Download"
                                                >
                                                    <Download size={14} />
                                                </a>
                                                {isAuthoritative && (
                                                    <button
                                                        onClick={() => handleDelete(doc.id, doc.title)}
                                                        disabled={deletingId === doc.id}
                                                        className="p-2 bg-slate-50 text-slate-400 rounded-lg hover:bg-red-500 hover:text-white transition-all disabled:opacity-50"
                                                        title="Delete"
                                                    >
                                                        {deletingId === doc.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default InstitutionalLibrary;
