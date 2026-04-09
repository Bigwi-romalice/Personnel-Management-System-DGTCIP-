const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(helmet({
    crossOriginResourcePolicy: false,
}));
app.use(morgan('dev'));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));
app.use('/uploads/institutional', express.static(path.join(__dirname, '../public/uploads/institutional')));

// Routes Placeholder
app.get('/', (req, res) => {
    res.json({ message: 'DGTCP Personnel Management API is running' });
});

// Auth Routes
const authRoutes = require('./routes/auth.routes');
const employeeRoutes = require('./routes/employee.routes');
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/attendance', require('./routes/attendance.routes'));
app.use('/api/leave', require('./routes/leave.routes'));
app.use('/api/performance', require('./routes/performance.routes'));
app.use('/api/documents', require('./routes/document.routes'));
app.use('/api/analytics', require('./routes/analytics.routes'));
app.use('/api/coordination', require('./routes/coordination.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/institutional', require('./routes/institutional.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));

// Server
const http = require('http');
const server = http.createServer(app);
const socket = require('./socket');
const io = socket.init(server);

io.on('connection', (client) => {
    console.log('Client connected:', client.id);

    // Clients can join rooms based on their roles
    client.on('join', (data) => {
        if (typeof data === 'string') {
            // Backward compatibility for just role
            if (data === 'HR' || data === 'ADMIN') {
                client.join('admin_hr_room');
            }
        } else if (data && data.role) {
            if (data.role === 'HR' || data.role === 'ADMIN') {
                client.join('admin_hr_room');
            }
            if (data.id) {
                client.join(`user_${data.id}`);
                console.log(`Client ${client.id} joined user_${data.id}`);
            }
        }
    });

    client.on('disconnect', () => {
        console.log('Client disconnected:', client.id);
    });
});

server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

process.on('SIGINT', async () => {
    await prisma.$disconnect();
    process.exit();
});
