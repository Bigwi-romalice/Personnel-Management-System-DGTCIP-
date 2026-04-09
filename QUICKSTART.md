# DGTCP Personnel Management System
## Quick Start Guide

### ⚡ Start the Application (Windows)

**Option 1: One-Click Start**
```bash
# Double-click this file or run from terminal
start-app.bat
```

**Option 2: Manual Start**

Open Terminal 1 (Backend):
```bash
cd Backend
npm start
```

Open Terminal 2 (Frontend):
```bash
cd Frontend
npm run dev
```

### 🌐 Access the Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000

### 🔐 Easy Setup (Works on any Laptop)

1. **Wait for Install**: Double-click `setup-system.bat` in the root folder.
   - This handles all folders and **automatically creates the database**.
   - (No need to install PostgreSQL or create manual databases!)
2. **Launch App**: Double-click `start-app.bat` to start the system.
3.### **Step 4: Use the System**
- Open **`http://localhost:5173`**.
- Click **"Login"**.
- 💡 **TROUBLESHOOTING LOGIN:**
  - **Email matches?** Double-check the email you registered with.
  - **Selected Role?** You MUST select the exact same Role you used when registering.
  - **Test with seed accounts:**
    - Email: `supervisor@gmail.com` | Password: `password123` | Role: **SUPERVISOR**
    - Email: `it@gmail.com` | Password: `password123` | Role: **IT_ASSISTANCE**
- If it still fails, run `node debug-db.js` in the `Backend` folder to see the database error. ✅configuration.
   ✅ Professional premium design.
   ✅ Auto-generates IDs and keeps data locally.
   ✅ READY TO USE! 🚀

   - Open `Backend/.env`
   - Ensure the `DATABASE_URL` matches your PostgreSQL password:
     `DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/dgtcip_db?schema=public"`
4. **Run Setup**: Double-click `setup-system.bat` in the root folder.
   - This installs dependencies and **creates all database tables**.
   - If it fails, double-check your PostgreSQL password in `.env`.
5. **Start the App**: Double-click `start-app.bat` to launch both Backend and Frontend.
6. **Access**: Open http://localhost:5173 in your browser
7. **Register**: Click "Register" to create your first admin account. ✅
8. **Success**: You're ready to use the system!

### 📋 What You Can Do

#### 1. Register Employees
- Click "Dashboard" → "Register Employee"
- Fill in employee details
- System auto-generates employee ID
- Upload documents

#### 2. Track Attendance
- Click "Attendance" in sidebar
- Click "Check In Now" to start tracking
- View attendance history and stats

#### 3. Manage Leave Requests
- Click "Leave Requests" in sidebar
- Submit new leave requests
- Approve/reject requests (if you're a manager/admin)
- View leave balance

#### 4. Performance & Goals
- Click "Performance" in sidebar
- Switch to "GOALS" tab
- Click "New Goal" to create employee goals
- Track progress with visual progress bars
- Update goals status and progress percentage
- View performance evaluations in "EVALUATIONS" tab

#### 5. View Analytics
- Click "Analytics" in sidebar
- See workforce trends
- Department distribution
- Performance metrics

#### 6. Manage Documents
- Click "Documents" in sidebar
- Upload employee documents
- Version control
- Search and filter

### 🎯 Testing the Goals Module

1. Navigate to http://localhost:5173/performance
2. Click "GOALS" tab
3. Click "New Goal"
4. Fill in:
   - **Title**: "Complete Q1 Budget Report"
   - **Employee ID**: Get from employees page or API
   - **Description**: "Prepare comprehensive budget analysis"
   - **Deadline**: Select future date
5. Click "Create Goal"
6. View the goal with progress bar
7. Goals update in real-time from the backend

### 🔧 API Testing (Optional)

Use Postman or cURL to test the API:

**Create Employee:**
```bash
curl -X POST http://localhost:5000/api/employees \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@dgtcip.gov.td",
    "department": "Finance",
    "position": "Accountant",
    "hireDate": "2026-02-14"
  }'
```

**Create Goal:**
```bash
curl -X POST http://localhost:5000/api/performance/goal \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": "employee-uuid-here",
    "title": "Complete Financial Audit",
    "description": "Q4 comprehensive audit",
    "deadline": "2026-12-31"
  }'
```

**Get All Goals:**
```bash
curl http://localhost:5000/api/performance/goals
```

### ❗ Troubleshooting

**Backend won't start:**
```bash
cd Backend
npm install
npm start
```

**Frontend shows errors:**
```bash
cd Frontend
npm install
npm run dev
```

**Database issues:**
```bash
cd Backend
npx prisma db push
```

**Port already in use:**
- Stop other applications using ports 5000 or 5173
- Or modify ports in Backend/src/index.js and Frontend/vite.config.ts

### 📱 Browser Compatibility

- ✅ Chrome (Recommended)
- ✅ Firefox
- ✅ Edge
- ✅ Safari

### 🚀 System Requirements

- Node.js v18+
- 4GB RAM minimum
- Modern web browser
- Windows/Mac/Linux

### 📞 Need Help?

Check the full README.md for comprehensive documentation.

---

**Enjoy using DGTCP Personnel Management System! 🎉**
