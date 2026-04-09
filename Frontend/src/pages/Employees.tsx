import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { API_BASE_URL } from '../services/api';
import {
    Users,
    Search,
    Filter,
    Plus,
    MoreHorizontal,
    Mail,
    Phone,
    Briefcase,
    MapPin
} from 'lucide-react';
import EmployeeDetailModal, { type Employee } from '../components/EmployeeDetailModal';

const Employees = () => {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const isRtl = i18n.resolvedLanguage === 'ar';
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDepartment, setFilterDepartment] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    const canRegister = user?.role === 'ADMIN' || user?.role === 'HR';

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await api.get('/employees');
            setEmployees(response.data);
        } catch (error) {
            console.error('Error fetching employees:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchEmployees();
    }, [fetchEmployees]);

    const filteredEmployees = employees.filter(employee => {
        const matchesSearch = (
            employee.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.employeeNumber?.toLowerCase().includes(searchTerm.toLowerCase())
        );
        const matchesDepartment = filterDepartment ? employee.department === filterDepartment : true;

        // Role-based visibility
        const isSupervisor = user?.role === 'SUPERVISOR';
        const isAdminOrHR = user?.role === 'ADMIN' || user?.role === 'HR';
        const isIT = user?.role === 'IT_ASSISTANCE';

        if (isAdminOrHR || isIT || isSupervisor) {
            // Admin, HR, IT, and Supervisors see everyone
            return matchesSearch && matchesDepartment;
        }

        // Default: others see only themselves (though they usually won't access this page)
        return matchesSearch && matchesDepartment && employee.id === user.employee?.id;
    });

    const getInitials = useCallback((first: string = '', last: string = '') => {
        return `${first.charAt(0) || ''}${last.charAt(0) || ''}`.toUpperCase();
    }, []);

    const departments = Array.from(new Set(employees.map(e => e.department))).filter(Boolean);

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className={`flex justify-between items-center ${isRtl ? 'flex-row-reverse' : ''}`}>
                <div className={isRtl ? 'text-right' : ''}>
                    <h2 className="text-3xl font-bold text-premium-blue">{t('employees')}</h2>
                    <p className="text-slate-500 mt-1">{t('employeeDirectorySubtitle', { defaultValue: 'Manage personnel records and directory' })}</p>
                </div>
                {canRegister && (
                    <button
                        onClick={() => navigate('/register-employee')}
                        className={`btn-primary flex items-center ${isRtl ? 'space-x-reverse space-x-2' : 'space-x-2'}`}
                    >
                        <Plus size={20} />
                        <span>{t('registerEmployee')}</span>
                    </button>
                )}
            </div>

            <div className={`flex items-center space-x-4 ${isRtl ? 'flex-row-reverse space-x-reverse' : ''}`}>
                <div className="flex-1 relative">
                    <Search className={`absolute top-1/2 transform -translate-y-1/2 text-slate-400 ${isRtl ? 'right-4' : 'left-4'}`} size={20} />
                    <input
                        type="text"
                        placeholder={t('searchPlaceholder')}
                        className={`w-full py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-premium-accent/20 outline-none transition-all ${isRtl ? 'pr-12 pl-4 text-right' : 'pl-12 pr-4'}`}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="relative">
                    <Filter className={`absolute top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none ${isRtl ? 'right-4' : 'left-4'}`} size={20} />
                    <select
                        className={`py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-premium-accent/20 outline-none appearance-none cursor-pointer ${isRtl ? 'pr-12 pl-8 text-right' : 'pl-12 pr-8'}`}
                        value={filterDepartment}
                        onChange={(e) => setFilterDepartment(e.target.value)}
                    >
                        <option value="">{t('allDepartments', { defaultValue: 'All Departments' })}</option>
                        {departments.map((dept: string) => (
                            <option key={dept} value={dept}>{dept}</option>
                        ))}
                    </select>
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-premium-accent"></div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredEmployees.map((employee) => (
                        <div key={employee.id} className={`premium-card p-6 flex flex-col hover:border-premium-accent/50 group ${isRtl ? 'text-right' : ''}`}>
                            <div className={`flex justify-between items-start mb-4 ${isRtl ? 'flex-row-reverse' : ''}`}>
                                <div className={`flex items-center space-x-4 ${isRtl ? 'flex-row-reverse space-x-reverse' : ''}`}>
                                    <div className="w-12 h-12 rounded-full bg-premium-accent/10 flex items-center justify-center text-premium-accent font-bold text-lg overflow-hidden border-2 border-slate-50">
                                        {employee.photo ? (
                                            <img src={`${API_BASE_URL}${employee.photo}`} alt="Profile" className="w-full h-full object-cover" />
                                        ) : (
                                            getInitials(employee.firstName, employee.lastName)
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-premium-blue group-hover:text-premium-accent transition-colors">
                                            {employee.firstName} {employee.lastName}
                                        </h3>
                                        <p className="text-xs text-slate-400 font-medium">{employee.employeeNumber}</p>
                                    </div>
                                </div>
                                <button className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-premium-blue transition-colors">
                                    <MoreHorizontal size={20} />
                                </button>
                            </div>

                            <div className="space-y-3 mb-6 flex-1">
                                <div className={`flex items-center space-x-3 text-sm text-slate-500 ${isRtl ? 'flex-row-reverse space-x-reverse' : ''}`}>
                                    <Briefcase size={16} className="text-slate-400" />
                                    <span>{employee.position}</span>
                                </div>
                                <div className={`flex items-center space-x-3 text-sm text-slate-500 ${isRtl ? 'flex-row-reverse space-x-reverse' : ''}`}>
                                    <Users size={16} className="text-slate-400" />
                                    <span>{employee.department}</span>
                                </div>
                                <div className={`flex items-center space-x-3 text-sm text-slate-500 ${isRtl ? 'flex-row-reverse space-x-reverse' : ''}`}>
                                    <MapPin size={16} className="text-slate-400" />
                                    <span>{t('coordination')}: {employee.coordination || 'Direction Générale'}</span>
                                </div>
                                <div className={`flex items-center space-x-3 text-sm text-slate-500 ${isRtl ? 'flex-row-reverse space-x-reverse' : ''}`}>
                                    <Mail size={16} className="text-slate-400" />
                                    <span className="truncate">{employee.email}</span>
                                </div>
                                {employee.phone && (
                                    <div className={`flex items-center space-x-3 text-sm text-slate-500 ${isRtl ? 'flex-row-reverse space-x-reverse' : ''}`}>
                                        <Phone size={16} className="text-slate-400" />
                                        <span>{employee.phone}</span>
                                    </div>
                                )}
                            </div>

                            <div className={`pt-4 border-t border-slate-100 flex items-center justify-between ${isRtl ? 'flex-row-reverse' : ''}`}>
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${employee.status === 'ACTIVE'
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-slate-100 text-slate-600'
                                    }`}>
                                    {t(`status_${employee.status}`, { defaultValue: employee.status })}
                                </span>
                                <button
                                    onClick={() => setSelectedEmployee(employee)}
                                    className="text-sm font-medium text-premium-accent hover:underline"
                                >
                                    {t('viewProfile', { defaultValue: 'View Profile' })}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {!isLoading && filteredEmployees.length === 0 && (
                <div className="text-center py-20 bg-slate-50 dark:bg-slate-800/20 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                    <Users className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                    <h3 className="text-lg font-medium text-slate-600 dark:text-slate-300">{t('noEmployeesFound', { defaultValue: 'No employees found' })}</h3>
                    <p className="text-slate-500">{t('noEmployeesSubtitle', { defaultValue: 'Try adjusting your search or register a new employee.' })}</p>
                </div>
            )}

            {selectedEmployee && (
                <EmployeeDetailModal
                    employee={selectedEmployee}
                    onClose={() => setSelectedEmployee(null)}
                />
            )}
        </div>
    );
};

export default Employees;
