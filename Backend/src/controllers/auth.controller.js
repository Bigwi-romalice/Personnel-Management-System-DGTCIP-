const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const nodemailer = require('nodemailer');

const prisma = new PrismaClient();

// Email Transporter Setup
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
    tls: {
        rejectUnauthorized: false
    }
});

const register = async (req, res) => {
    try {
        const { email, password, fullName, department, coordination, role, position } = req.body;

        // Validation
        if (!email || !password || !fullName || !department) {
            return res.status(400).json({ message: 'Please provide all required fields' });
        }

        // Check if User OR Employee already exists with this email
        const [existingUser, existingEmployee] = await Promise.all([
            prisma.user.findUnique({ where: { email } }),
            prisma.employee.findUnique({ where: { email } })
        ]);

        if (existingUser || existingEmployee) {
            console.log(`Registration blocked: ${email} already in use.`);
            return res.status(400).json({ message: 'A user or employee with this email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        // Split full name
        const nameParts = fullName.trim().split(' ');
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(' ') || '';

        // Standard DGTCIP Employee Number with uniqueness check
        let employeeNumber;
        let isUnique = false;
        while (!isUnique) {
            const year = new Date().getFullYear();
            const random = Math.floor(1000 + Math.random() * 9000);
            employeeNumber = `DGTCIP-${year}-${random}`;
            const existing = await prisma.employee.findUnique({ where: { employeeNumber } });
            if (!existing) isUnique = true;
        }

        console.log(`Attempting to create User & Employee: ${fullName} (${email})`);

        // Transaction to create User and Employee
        const result = await prisma.$transaction(async (tx) => {
            // 1. Create Employee
            console.log('Step 1: Creating Employee records...');
            const employee = await tx.employee.create({
                data: {
                    employeeNumber,
                    firstName,
                    lastName,
                    email,
                    department,
                    coordination,
                    position: position || 'Staff',
                    status: 'ACTIVE',
                    hireDate: new Date(),
                }
            });

            // 2. Create User linked to Employee
            console.log('Step 2: Creating User record...');
            const user = await tx.user.create({
                data: {
                    email,
                    password: hashedPassword,
                    role: role || 'STAFF',
                    employeeId: employee.id
                }
            });

            return { user, employee };
        });

        console.log('Registration complete.');

        res.status(201).json({
            message: 'User and Employee record created successfully',
            userId: result.user.id,
            employeeId: result.employee.id
        });
    } catch (error) {
        console.error("Registration Error Detail:", {
            code: error.code,
            message: error.message,
            stack: error.stack
        });

        if (error.code === 'P2002') {
            return res.status(400).json({
                message: 'Registration failed: Email or Employee ID already exists.',
                error: error.message
            });
        }

        res.status(500).json({ message: 'Error creating user', error: error.message });
    }
};

const login = async (req, res) => {
    try {
        const { email, password, role } = req.body;

        const user = await prisma.user.findUnique({
            where: { email },
            include: { employee: true },
        });

        if (!user) return res.status(404).json({ message: 'User not found' });

        // Check if the selected role matches the user's registered role
        if (role && user.role !== role) {
            return res.status(403).json({
                message: `Access denied. This account is registered as ${user.role}. Please select the correct role to login.`
            });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET || 'fallback_secret',
            { expiresIn: '8h' }
        );

        res.status(200).json({
            token,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                employee: user.employee,
            },
        });
    } catch (error) {
        res.status(500).json({ message: 'Error logging in', error: error.message });
    }
};

const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await prisma.user.findUnique({ where: { email } });

        if (!user) {
            return res.status(200).json({ message: 'If an account exists with that email, a password reset code has been sent.' });
        }

        // Generate 6-digit code
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

        // Save code to database
        await prisma.user.update({
            where: { email },
            data: {
                resetCode: code,
                resetCodeExpires: expires
            }
        });

        // Send Email
        const mailOptions = {
            from: process.env.SMTP_FROM,
            to: email,
            subject: 'DGTCIP - Password Reset Code',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; rounded: 12px;">
                    <h2 style="color: #1e293b; text-align: center;">DGTCIP Password Reset</h2>
                    <p>Hello,</p>
                    <p>You requested a password reset for your account at the Directorate General of the Treasury (DGTCIP). Please use the following code to complete the process:</p>
                    <div style="background-color: #f1f5f9; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; color: #2563eb; letter-spacing: 5px; margin: 20px 0; border-radius: 8px;">
                        ${code}
                    </div>
                    <p style="color: #64748b; font-size: 14px;">This code will expire in 15 minutes. If you did not request this, please ignore this email.</p>
                    <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;">
                    <p style="font-size: 12px; color: #94a3b8; text-align: center;">DGTCIP Personnel Management System &copy; 2026</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Password reset email sent to: ${email}`);

        res.status(200).json({
            message: 'If an account exists with that email, a password reset code has been sent.'
        });
    } catch (error) {
        console.error("Forgot Password Error:", error);
        // Provide cleaner error messages if it's an SMTP issue
        if (error.code === 'EAUTH') {
            return res.status(500).json({ message: 'Email authentication failed. Please check your App Password.' });
        }
        res.status(500).json({ message: 'Error in forgot password request', error: error.message });
    }
};

const resetPassword = async (req, res) => {
    try {
        const { email, code, newPassword } = req.body;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return res.status(404).json({ message: 'User not found' });

        // Verify code and expiration
        if (!user.resetCode || user.resetCode !== code || new Date() > new Date(user.resetCodeExpires)) {
            return res.status(400).json({ message: 'Invalid or expired reset code' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);

        // Update password and clear reset code
        await prisma.user.update({
            where: { email },
            data: {
                password: hashedPassword,
                resetCode: null,
                resetCodeExpires: null
            }
        });

        res.status(200).json({ message: 'Password has been reset successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error resetting password', error: error.message });
    }
};

const adminResetPassword = async (req, res) => {
    try {
        const { userId, newPassword } = req.body;
        const { role } = req.user;

        // Ensure only ADMIN or IT_ASSISTANCE can do this
        if (role !== 'ADMIN' && role !== 'IT_ASSISTANCE') {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);

        await prisma.$transaction([
            prisma.user.update({
                where: { id: userId },
                data: { password: hashedPassword }
            }),
            prisma.auditLog.create({
                data: {
                    userId: req.user.id,
                    action: 'ADMIN_PASSWORD_RESET',
                    resource: 'User',
                    details: `Administrator reset password for user ID: ${userId}`
                }
            })
        ]);

        res.status(200).json({ message: 'Password reset successful by administrator' });
    } catch (error) {
        res.status(500).json({ message: 'Error resetting password', error: error.message });
    }
};

module.exports = { register, login, forgotPassword, resetPassword, adminResetPassword };
