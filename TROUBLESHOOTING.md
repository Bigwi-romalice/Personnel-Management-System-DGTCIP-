# 🔧 Troubleshooting: "Failed to create goal"

## Issue
You're seeing "Failed to create goal" error when trying to create a new goal.

## Root Cause
This happens when there are **no employees in the database** yet. Goals must be assigned to existing employees.

---

## ✅ Solution: Register an Employee First

### Method 1: Using the Web Interface (Recommended)

1. **Navigate to Dashboard**
   - Open http://localhost:5173
   - You should see the Dashboard page

2. **Click "Register Employee"**
   - Look for the blue "Register Employee" button in the top right
   - Fill in the employee registration form:
     - First Name: e.g., "John"
     - Last Name: e.g., "Doe"
     - Email: e.g., "john.doe@dgtcip.gov.td"
     - Phone: e.g., "+235 66 00 00 01"
     - Department: e.g., "Finance"
     - Position: e.g., "Financial Analyst"
     - Hire Date: Select a date

3. **Submit the Form**
   - The system will auto-generate an employee ID
   - Employee will be saved to the database

4. **Create Goals**
   - Now go to Performance → GOALS tab
   - Click "New Goal"
   - You'll see the employee in the dropdown! ✅

---

### Method 2: Using Postman/API Client

If you prefer to use an API client:

```http
POST http://localhost:5000/api/employees
Content-Type: application/json

{
  "firstName": "Jean",
  "lastName": "Dupont",
  "email": "jean.dupont@dgtcip.gov.td",
  "phone": "+235 66 00 00 02",
  "department": "IT",
  "position": "Systems Administrator",
  "hireDate": "2026-02-14"
}
```

---

### Method 3: Using Node.js Script

Create a file `create-test-employee.js` in the Backend directory:

```javascript
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createTestEmployee() {
    try {
        const employee = await prisma.employee.create({
            data: {
                employeeNumber: `DGTCIP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
                firstName: "Test",
                lastName: "Employee",
                email: "test.employee@dgtcip.gov.td",
                phone: "+235 66 99 99 99",
                department: "Human Resources",
                position: "HR Assistant",
                hireDate: new Date()
            }
        });
        console.log("✅ Employee created successfully:", employee);
    } catch (error) {
        console.error("❌ Error:", error);
    } finally {
        await prisma.$disconnect();
    }
}

createTestEmployee();
```

Run it:
```bash
cd Backend
node create-test-employee.js
```

---

## 🎯 Updated Goal Creation Flow

Now when you create a goal:

1. **Click "New Goal"** in the Performance → GOALS tab
2. **Select Employee** from the dropdown (not manual ID entry!)
3. **Fill in the details**:
   - Title: "Complete Q1 Budget Report"
   - Description: "Prepare comprehensive budget analysis"
   - Deadline: Select a future date
4. **Submit**

The dropdown now shows all employees in the format:
```
John Doe - Finance
Jane Smith - IT
etc.
```

---

## 🔍 How to Verify Employees Exist

### Check via UI:
- Navigate to the **Employees** page in the sidebar
- You should see a list of registered employees

### Check via API:
```bash
# Windows PowerShell:
Invoke-WebRequest http://localhost:5000/api/employees

# Or open in browser:
http://localhost:5000/api/employees
```

If you see `[]` (empty array), that means no employees exist yet.

---

## ✨ Improvements Made

1. **Employee Dropdown**: Instead of typing UUID manually, you now select from a list
2. **Better Error Messages**: The system now tells you exactly what went wrong
3. **Validation**: Backend checks if employee exists before creating goal
4. **Visual Feedback**: Warning message if no employees are registered

---

## 🎉 You're All Set!

Once you have at least one employee registered, goal creation will work perfectly!

**Next Steps:**
1. Register 2-3 test employees
2. Create goals for them
3. Track their progress
4. Enjoy the full Goals Management system!

---

**Need more help?** Check the main README.md or QUICKSTART.md guides.
