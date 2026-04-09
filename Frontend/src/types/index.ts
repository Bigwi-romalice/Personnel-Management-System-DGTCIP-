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
    user?: {
        role: string;
    };
}

export interface User {
    id: string;
    email: string;
    role: string;
    employee?: Employee;
    employeeId?: string;
}
