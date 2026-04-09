import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import api, { API_BASE_URL } from '../services/api';
import {
    Clock,
    Play,
    Square,
    Loader2,
    MapPin
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface AttendanceLog {
    id: string;
    employeeId: string;
    date: string;
    checkIn: string;
    checkOut?: string;
    status: string;
    locationIn?: string;
    latitude?: number;
    longitude?: number;
    absenceNumber?: number;
    lateNumber?: number;
    employee?: {
        firstName: string;
        lastName: string;
        department: string;
        photo?: string;
    };
}

const Attendance = () => {
    const { t } = useTranslation();
    const [isCheckedIn, setIsCheckedIn] = useState(false);
    const [logs, setLogs] = useState<AttendanceLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [sessionTime, setSessionTime] = useState('00:00:00');
    const timerRef = useRef<number | null>(null);
    const [employeeId, setEmployeeId] = useState<string | null>(null);

    const fetchLogs = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get('/attendance');
            const allLogs: AttendanceLog[] = response.data;
            setLogs(allLogs);

            // Try to find an active session for today for the current employee
            const userStr = localStorage.getItem('user');
            if (userStr) {
                const user = JSON.parse(userStr);
                const empId = user.employeeId || user.employee?.id;

                if (empId) {
                    const today = new Date().toISOString().split('T')[0];
                    const activeSession = allLogs.find((l) =>
                        l.employeeId === empId &&
                        l.date.startsWith(today) &&
                        !l.checkOut
                    );

                    if (activeSession) {
                        setIsCheckedIn(true);
                        startTimer(new Date(activeSession.checkIn));
                    }
                }
            }
        } catch (err) {
            console.error("Error fetching attendance logs:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) {
            const user = JSON.parse(userStr);
            const empId = user.employeeId || user.employee?.id;
            if (empId) setEmployeeId(empId);
        }
        fetchLogs();
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [fetchLogs]);

    const startTimer = (startTime: Date) => {
        if (timerRef.current) clearInterval(timerRef.current);

        timerRef.current = setInterval(() => {
            const now = new Date();
            const diff = now.getTime() - startTime.getTime();

            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            setSessionTime(
                `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
            );
        }, 1000);
    };

    const OFFICE_LAT = 12.1100;
    const OFFICE_LON = 15.0500;
    const ALLOWED_DISTANCE_METERS = 10000000; // 10,000 km to allow testing from any location

    const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371e3; // Earth radius in meters
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    };

    const handleCheckIn = async () => {
        if (!employeeId) {
            alert("Employee ID not found. Please log in again.");
            return;
        }

        setLoading(true);

        if (!navigator.geolocation) {
            alert("Geolocation is not supported by your browser. Attendance must be done at the office.");
            setLoading(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;
            const distance = getDistance(latitude, longitude, OFFICE_LAT, OFFICE_LON);

            if (distance > ALLOWED_DISTANCE_METERS) {
                alert(`Check-in failed. You are ${Math.round(distance / 1000)}km away from the office. Please check in when you are at the DGTCP premises.`);
                setLoading(false);
                return;
            }

            try {
                const res = await api.post('/attendance/check-in', {
                    employeeId,
                    latitude,
                    longitude
                });
                setIsCheckedIn(true);
                startTimer(new Date(res.data.checkIn));
                fetchLogs();
            } catch (err) {
                let msg = "Failed to check in";
                if (axios.isAxiosError(err)) {
                    msg = err.response?.data?.message || msg;
                }
                alert(msg);
                setLoading(false);
            }
        }, (error) => {
            console.error("Geolocation Error:", error);
            let errorMessage = "Unable to retrieve your location.";

            switch (error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage = "Location permission denied. Please enable location services in your browser settings.";
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage = "Location information is unavailable.";
                    break;
                case error.TIMEOUT:
                    errorMessage = "Location request timed out.";
                    break;
            }

            // Fallback for Development: If on localhost, allow check-in with office coordinates if GPS fails
            if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                console.warn("GPS failed, using office coordinates for development check-in.");
                handleDevelopmentCheckIn();
            } else {
                alert(`${errorMessage} Check-in must be done at the office with Location Services enabled.`);
                setLoading(false);
            }
        }, {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0
        });
    };

    const handleDevelopmentCheckIn = async () => {
        try {
            const res = await api.post('/attendance/check-in', {
                employeeId,
                latitude: OFFICE_LAT,
                longitude: OFFICE_LON
            });
            setIsCheckedIn(true);
            startTimer(new Date(res.data.checkIn));
            fetchLogs();
            alert("Success (Development Mode): Checked in using official office coordinates.");
        } catch (err) {
            let msg = "Development check-in failed";
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || msg;
            }
            alert(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleCheckOut = async () => {
        if (!employeeId) return;

        try {
            await api.post('/attendance/check-out', { employeeId });
            setIsCheckedIn(false);
            if (timerRef.current) clearInterval(timerRef.current);
            setSessionTime('00:00:00');
            fetchLogs();
        } catch (err) {
            let msg = "Failed to check out";
            if (axios.isAxiosError(err)) {
                msg = err.response?.data?.message || msg;
            }
            alert(msg);
        }
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const formatTime = (dateStr: string | null) => {
        if (!dateStr) return '--:--';
        return new Date(dateStr).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-bold text-premium-blue">{t('attendanceTracking', { defaultValue: 'Attendance Tracking' })}</h2>
                    <p className="text-slate-500 mt-1">{t('attendanceSubtitle', { defaultValue: 'Digital Timesheet • DGTCP Directorate General' })}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1 space-y-6">
                    <div className="premium-card p-8 flex flex-col items-center text-center space-y-6">
                        <div className={`w-24 h-24 rounded-full flex items-center justify-center ${isCheckedIn ? 'bg-blue-100 text-premium-accent' : 'bg-blue-50 text-blue-300'
                            }`}>
                            <Clock size={48} className={isCheckedIn ? 'animate-pulse' : ''} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold text-premium-blue">
                                {sessionTime}
                            </h3>
                            <p className="text-slate-400 font-medium">{t('sessionTime', { defaultValue: 'Current Session Time' })}</p>
                        </div>

                        <button
                            onClick={isCheckedIn ? handleCheckOut : handleCheckIn}
                            className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center space-x-2 transition-all active:scale-95 ${isCheckedIn
                                ? 'bg-blue-900 text-white shadow-lg shadow-blue-200 hover:bg-black'
                                : 'bg-premium-accent text-white shadow-lg shadow-blue-200 hover:bg-blue-600'
                                }`}
                        >
                            {isCheckedIn ? <Square size={20} /> : <Play size={20} />}
                            <span>{isCheckedIn ? t('checkOut') : t('checkIn')}</span>
                        </button>

                        <div className="w-full pt-6 border-t border-slate-100 flex justify-between text-sm">
                            <div className="flex flex-col items-center">
                                <span className="text-slate-400">{t('systemDate', { defaultValue: 'System Date' })}</span>
                                <span className="font-bold text-premium-blue">{new Date().toLocaleDateString()}</span>
                            </div>
                            <div className="flex flex-col items-center">
                                <span className="text-slate-400">{t('workShift', { defaultValue: 'Work Shift' })}</span>
                                <span className="font-bold text-premium-blue">08:00 - 17:00</span>
                            </div>
                        </div>
                    </div>

                    <div className="premium-card p-6 space-y-4">
                        <h4 className="font-bold text-sm uppercase tracking-wider text-slate-400">{t('attendanceStats', { defaultValue: 'Attendance Stats' })}</h4>
                        <div className="flex justify-between items-center">
                            <span className="text-slate-600 font-medium">{t('onTimeDays', { defaultValue: 'On-time Days' })}</span>
                            <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg font-bold">
                                {logs.filter(l => l.status === 'PRESENT' && l.employeeId === employeeId).length}
                            </span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-slate-600 font-medium">{t('lateArrivals', { defaultValue: 'Late Arrivals' })}</span>
                            <span className="px-3 py-1 bg-slate-50 text-slate-500 rounded-lg font-bold">
                                {logs.filter(l => l.status === 'LATE' && l.employeeId === employeeId).length}
                            </span>
                        </div>
                        <div className="flex justify-between items-center text-rose-600">
                            <span className="font-medium">{t('totalAbsences', { defaultValue: 'Total Absences' })}</span>
                            <span className="px-3 py-1 bg-rose-50 rounded-lg font-bold">
                                {logs.filter(l => l.status === 'ABSENT' && l.employeeId === (employeeId || '')).length}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-2 premium-card overflow-hidden">
                    <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                        <h4 className="text-lg font-bold">{t('historyLogs', { defaultValue: 'History Logs' })}</h4>
                        <button
                            onClick={fetchLogs}
                            className="text-premium-accent font-bold text-sm hover:underline flex items-center gap-1"
                        >
                            {t('refresh', { defaultValue: 'Refresh' })}
                        </button>
                    </div>
                    <div className="overflow-x-auto">
                        {loading ? (
                            <div className="p-12 text-center text-slate-400">
                                <Loader2 size={48} className="mx-auto mb-4 animate-spin text-slate-300" />
                                <p>Loading logs...</p>
                            </div>
                        ) : (
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="bg-slate-50 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                        <th className="px-6 py-4">{t('employee', { defaultValue: 'Employee' })}</th>
                                        <th className="px-6 py-4">{t('date', { defaultValue: 'Date' })}</th>
                                        <th className="px-6 py-4">{t('checkIn')}</th>
                                        <th className="px-6 py-4">{t('checkOut')}</th>
                                        <th className="px-6 py-4">{t('status')}</th>
                                        <th className="px-6 py-4">{t('actions')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {logs
                                        .filter(log => {
                                            const userStr = localStorage.getItem('user');
                                            if (!userStr) return false;
                                            const u = JSON.parse(userStr);
                                            // Staff: show only their own. Others: Backend already filters appropriately.
                                            if (u.role === 'STAFF') {
                                                const myEmpId = u.employeeId || u.employee?.id;
                                                return log.employeeId === myEmpId;
                                            }
                                            return true;
                                        })
                                        .map((log) => (
                                            <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 text-xs font-bold overflow-hidden border border-slate-200">
                                                            {log.employee?.photo ? (
                                                                <img src={`${API_BASE_URL}${log.employee.photo}`} alt="Profile" className="w-full h-full object-cover" />
                                                            ) : (
                                                                <span>{log.employee?.firstName?.[0]}{log.employee?.lastName?.[0]}</span>
                                                            )}
                                                        </div>
                                                        <span className="text-sm font-bold text-premium-blue">
                                                            {log.employee ? `${log.employee.firstName} ${log.employee.lastName}` : '---'}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-sm font-bold text-premium-blue">{formatDate(log.date)}</td>
                                                <td className="px-6 py-4 text-sm text-slate-500 font-medium">{formatTime(log.checkIn)}</td>
                                                <td className="px-6 py-4 text-sm text-slate-500 font-medium">{log.checkOut ? formatTime(log.checkOut) : '---'}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${log.status === 'PRESENT' ? 'bg-blue-50 text-blue-600' :
                                                        log.status === 'ABSENT' ? 'bg-rose-50 text-rose-600' :
                                                            log.status === 'LATE' ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-500'
                                                        }`}>
                                                        {log.status === 'ABSENT' && (log as any).absenceNumber ? `ABSENCE #${(log as any).absenceNumber}` :
                                                            log.status === 'LATE' && (log as any).lateNumber ? `LATE #${(log as any).lateNumber}` : log.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    {log.latitude && log.longitude ? (
                                                        <a
                                                            href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-slate-400 hover:text-premium-accent transition-colors flex items-center gap-1 text-[10px] font-bold uppercase"
                                                            title="View on Google Maps"
                                                        >
                                                            <MapPin size={18} />
                                                            <span>Map</span>
                                                        </a>
                                                    ) : (
                                                        <span className="text-slate-300 text-[10px] uppercase font-bold">No Location</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    {logs.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="text-center py-12 text-slate-400">
                                                {t('noAttendanceLogs', { defaultValue: 'No attendance logs found.' })}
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
    );
};

export default Attendance;
