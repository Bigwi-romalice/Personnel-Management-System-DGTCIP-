import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import api, { API_BASE_URL } from '../services/api';
import {
    FileText,
    Search,
    Upload,
    Folder,
    Download,
    Eye,
    Shield,
    FileCode,
    FileImage,
    Filter,
    Loader2,
    X,
    Trash2,
    FileBadge,
    FolderOpen
} from 'lucide-react';

interface Document {
    id: string;
    name: string;
    type: string;
    url: string;
    createdAt: string;
    employee?: {
        firstName: string;
        lastName: string;
    };
}

interface Employee {
    id: string;
    firstName: string;
    lastName: string;
    employeeNumber: string;
}

const DocumentManagement = () => {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeFolder, setActiveFolder] = useState('ALL');
    const [searchQuery, setSearchQuery] = useState('');
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [uploadData, setUploadData] = useState({
        file: null as File | null,
        type: 'CONTRACT',
        employeeId: ''
    });
    const [isUploading, setIsUploading] = useState(false);

    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    const isAdmin = user?.role === 'ADMIN' || user?.role === 'HR';

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const docRes = await api.get('/documents');
            setDocuments(docRes.data);

            // Only fetch employee list for admin/HR
            if (isAdmin) {
                const empRes = await api.get('/employees');
                setEmployees(empRes.data);
            }
        } catch (err) {
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    }, [isAdmin]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleUploadSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!uploadData.file) {
            alert('Please select a file to upload.');
            return;
        }

        if (isAdmin && !uploadData.employeeId) {
            alert('Please select a target employee.');
            return;
        }

        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', uploadData.file);
        formData.append('type', uploadData.type);

        if (uploadData.employeeId) {
            formData.append('employeeId', uploadData.employeeId);
        }

        try {
            await api.post('/documents', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setShowUploadModal(false);
            setUploadData({ file: null, type: 'CONTRACT', employeeId: isAdmin ? '' : uploadData.employeeId });
            // Switch to the folder matching the uploaded document type
            setActiveFolder(uploadData.type);
            fetchData();
        } catch (err) {
            let msg = 'Upload failed. Please try again.';
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || msg;
            }
            alert(msg);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDelete = async (docId: string, docName: string) => {
        if (!window.confirm(`Are you sure you want to permanently delete "${docName}"? This action cannot be undone.`)) {
            return;
        }
        setDeletingId(docId);
        try {
            await api.delete(`/documents/${docId}`);
            setDocuments(prev => prev.filter(d => d.id !== docId));
        } catch (err) {
            let msg = 'Failed to delete document.';
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || msg;
            }
            alert(msg);
        } finally {
            setDeletingId(null);
        }
    };

    const filteredDocs = documents.filter(doc => {
        const matchesFolder = activeFolder === 'ALL' || doc.type === activeFolder;
        const matchesSearch =
            doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (doc.employee && `${doc.employee.firstName} ${doc.employee.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()));
        return matchesFolder && matchesSearch;
    });

    const categories = [
        { label: 'All Documents', value: 'ALL', icon: Folder, count: documents.length },
        { label: 'Contracts', value: 'CONTRACT', icon: FileText, count: documents.filter(d => d.type === 'CONTRACT').length },
        { label: 'ID Documents', value: 'ID', icon: Shield, count: documents.filter(d => d.type === 'ID').length },
        { label: 'Certificates', value: 'CERTIFICATE', icon: FileCode, count: documents.filter(d => d.type === 'CERTIFICATE').length },
        { label: 'Miscellaneous', value: 'OTHER', icon: FileBadge, count: documents.filter(d => d.type === 'OTHER').length },
    ];

    const getTypeIcon = (doc: Document) => {
        const name = doc.name.toLowerCase();
        if (name.endsWith('.pdf')) return <FileText size={24} />;
        if (name.match(/\.(jpg|jpeg|png|gif|webp)$/)) return <FileImage size={24} />;
        if (doc.type === 'CERTIFICATE') return <FileCode size={24} />;
        if (doc.type === 'ID') return <Shield size={24} />;
        return <FileText size={24} />;
    };

    const getTypeBadgeColor = (type: string) => {
        switch (type) {
            case 'CONTRACT': return 'bg-blue-50 text-blue-600';
            case 'ID': return 'bg-purple-50 text-purple-600';
            case 'CERTIFICATE': return 'bg-green-50 text-green-600';
            default: return 'bg-slate-100 text-slate-500';
        }
    };

    const getTypeLabel = (type: string) => {
        switch (type) {
            case 'CONTRACT': return 'Contract';
            case 'ID': return 'ID / Passport';
            case 'CERTIFICATE': return 'Certificate';
            default: return 'Miscellaneous';
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-bold text-premium-blue">Document Library</h2>
                    <p className="text-slate-500 mt-1">Secure repository and version control • DGTCP</p>
                </div>
                <button
                    onClick={() => setShowUploadModal(true)}
                    className="btn-primary flex items-center space-x-2 shadow-lg shadow-premium-accent/25 hover:shadow-premium-accent/40 active:scale-95 transition-all"
                >
                    <Upload size={18} />
                    <span>{isAdmin ? 'Upload New Asset' : 'Upload My Document'}</span>
                </button>
            </div>

            {/* Upload Modal */}
            {showUploadModal && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
                        <div className="p-6 bg-premium-blue text-white flex justify-between items-center">
                            <h3 className="text-xl font-bold">Secure Document Upload</h3>
                            <button onClick={() => setShowUploadModal(false)} className="text-white/60 hover:text-white transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleUploadSubmit} className="p-6 space-y-5">
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Target Employee</label>
                                {isAdmin ? (
                                    <select
                                        required
                                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm outline-none focus:ring-2 focus:ring-premium-accent/20 appearance-none"
                                        value={uploadData.employeeId}
                                        onChange={(e) => setUploadData({ ...uploadData, employeeId: e.target.value })}
                                    >
                                        <option value="">Select Employee...</option>
                                        {employees.map(emp => (
                                            <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.employeeNumber})</option>
                                        ))}
                                    </select>
                                ) : (
                                    <div className="px-4 py-3 bg-slate-50 rounded-xl text-sm font-bold text-slate-600 border border-slate-100 italic">
                                        Personal Upload: {user?.employee?.firstName} {user?.employee?.lastName}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Document Type / Folder</label>
                                <select
                                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm outline-none appearance-none focus:ring-2 focus:ring-premium-accent/20"
                                    value={uploadData.type}
                                    onChange={(e) => setUploadData({ ...uploadData, type: e.target.value })}
                                >
                                    <option value="CONTRACT">📄 Contract</option>
                                    <option value="ID">🪪 ID Card / Passport</option>
                                    <option value="CERTIFICATE">🎓 Certificate</option>
                                    <option value="OTHER">📁 Other / Miscellaneous</option>
                                </select>
                                <p className="text-[10px] text-slate-400">The document will be saved in the selected folder.</p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Select File</label>
                                <div className="relative">
                                    <input
                                        type="file"
                                        required
                                        onChange={(e) => setUploadData({ ...uploadData, file: e.target.files?.[0] || null })}
                                        className="w-full px-4 py-3 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl text-xs text-slate-500 file:hidden cursor-pointer hover:border-premium-accent transition-all"
                                    />
                                    {uploadData.file && (
                                        <div className="mt-2 text-[10px] font-bold text-premium-accent flex items-center space-x-2">
                                            <Shield size={12} />
                                            <span>Ready: {uploadData.file.name}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isUploading}
                                className="w-full py-4 bg-premium-accent text-white rounded-xl font-bold shadow-lg shadow-blue-500/10 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 mt-4"
                            >
                                {isUploading ? 'Uploading...' : 'Upload to Secure Library'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Sidebar */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="premium-card p-6 space-y-4">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Folders</h4>
                        <nav className="space-y-1">
                            {categories.map((cat) => (
                                <button
                                    key={cat.value}
                                    onClick={() => setActiveFolder(cat.value)}
                                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${activeFolder === cat.value
                                        ? 'bg-premium-accent text-white shadow-md shadow-blue-500/20'
                                        : 'text-slate-500 hover:bg-slate-50'
                                        }`}
                                >
                                    <div className="flex items-center space-x-3">
                                        {activeFolder === cat.value
                                            ? <FolderOpen size={16} />
                                            : <cat.icon size={16} />
                                        }
                                        <span>{cat.label}</span>
                                    </div>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${activeFolder === cat.value ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                        }`}>
                                        {cat.count}
                                    </span>
                                </button>
                            ))}
                        </nav>
                    </div>

                    <div className="premium-card p-6 space-y-4">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Storage Status</h4>
                        <div className="space-y-2">
                            <div className="flex justify-between text-xs font-bold">
                                <span className="text-premium-blue">{documents.length} file{documents.length !== 1 ? 's' : ''}</span>
                                <span className="text-slate-400">Secure</span>
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-premium-accent transition-all" style={{ width: `${Math.min((documents.length / 20) * 100, 100)}%` }}></div>
                            </div>
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium">Auto-archive enabled for documents older than 2 years.</p>
                    </div>
                </div>

                {/* Main Content */}
                <div className="lg:col-span-3 space-y-6">
                    {/* Search & Toolbar */}
                    <div className="premium-card p-4 flex items-center justify-between bg-white">
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                placeholder="Search by name or owner..."
                                className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-premium-accent/20 transition-all outline-none"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center space-x-4">
                            <div className="flex items-center space-x-2 text-xs text-slate-400 font-medium">
                                <Filter size={14} />
                                <span>{filteredDocs.length} result{filteredDocs.length !== 1 ? 's' : ''}</span>
                            </div>
                            <div className="h-8 w-[1px] bg-slate-100"></div>
                            <button onClick={fetchData} className="text-sm font-bold text-premium-accent hover:underline">Refresh</button>
                        </div>
                    </div>

                    {/* Current folder label */}
                    <div className="flex items-center space-x-2 text-sm text-slate-500 font-medium px-1">
                        <FolderOpen size={16} className="text-premium-accent" />
                        <span>
                            {categories.find(c => c.value === activeFolder)?.label || 'All Documents'}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span>{filteredDocs.length} document{filteredDocs.length !== 1 ? 's' : ''}</span>
                    </div>

                    {loading ? (
                        <div className="p-24 text-center text-slate-400">
                            <Loader2 size={48} className="mx-auto mb-4 animate-spin text-slate-300" />
                            <p>Accessing library...</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                            {filteredDocs.map((doc) => (
                                <div key={doc.id} className="premium-card p-6 group hover:border-premium-accent transition-all relative">
                                    {/* File type icon */}
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="p-3 rounded-xl bg-slate-50 text-slate-400 group-hover:bg-premium-accent/5 group-hover:text-premium-accent transition-colors">
                                            {getTypeIcon(doc)}
                                        </div>
                                        {/* Type badge */}
                                        <span className={`text-[10px] font-bold px-2 py-1 rounded-lg uppercase tracking-wide ${getTypeBadgeColor(doc.type)}`}>
                                            {getTypeLabel(doc.type)}
                                        </span>
                                    </div>

                                    {/* File name & type */}
                                    <div className="mb-4">
                                        <h5 className="font-bold text-premium-blue truncate" title={doc.name}>{doc.name}</h5>
                                        <p className="text-[10px] text-slate-400 font-medium mt-1">
                                            {new Date(doc.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </p>
                                    </div>

                                    {/* Footer */}
                                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Owner</span>
                                            <span className="text-xs font-bold text-premium-blue">
                                                {doc.employee ? `${doc.employee.firstName} ${doc.employee.lastName}` : 'System'}
                                            </span>
                                        </div>
                                        <div className="flex space-x-1">
                                            <a
                                                href={`${API_BASE_URL}${doc.url}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="View"
                                                className="p-2 bg-slate-50 text-slate-500 rounded-lg hover:bg-premium-accent hover:text-white transition-all"
                                            >
                                                <Eye size={15} />
                                            </a>
                                            <a
                                                href={`${API_BASE_URL}${doc.url}`}
                                                download={doc.name}
                                                title="Download"
                                                className="p-2 bg-slate-50 text-slate-500 rounded-lg hover:bg-premium-accent hover:text-white transition-all"
                                            >
                                                <Download size={15} />
                                            </a>
                                            <button
                                                onClick={() => handleDelete(doc.id, doc.name)}
                                                disabled={deletingId === doc.id}
                                                title="Delete"
                                                className="p-2 bg-slate-50 text-slate-500 rounded-lg hover:bg-red-500 hover:text-white transition-all disabled:opacity-50"
                                            >
                                                {deletingId === doc.id
                                                    ? <Loader2 size={15} className="animate-spin" />
                                                    : <Trash2 size={15} />
                                                }
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {filteredDocs.length === 0 && (
                                <div className="col-span-full p-16 text-center text-slate-400">
                                    <FolderOpen size={52} className="mx-auto mb-4 text-slate-200" />
                                    <p className="font-semibold text-slate-500">No documents in this folder</p>
                                    <p className="text-sm mt-1">Upload a document and select the correct type to see it here.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DocumentManagement;
