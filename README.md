# TaskForge – Team Project & Issue Management Platform

TaskForge is a full-stack team project and issue management platform designed to simplify project coordination, task assignment, progress tracking, and team collaboration.

It provides a centralized workspace where Project Managers, Team Leads, Developers, and Testers can collaborate efficiently through role-based access control, task management, Kanban boards, and bug tracking.

## 🚀 Features

### 🔐 Authentication & Authorization
- Secure user authentication using JSON Web Tokens (JWT).
- Password hashing using bcrypt.
- Role-Based Access Control (RBAC) to manage user permissions.
- Protected routes and role-specific access.

### 📁 Project Management
- Create and manage projects.
- Add and remove team members from projects.
- Assign project management responsibilities.
- View projects and their associated tasks.

### 📋 Task Management
- Create, assign, and manage tasks.
- Set task priorities (Low, Medium, High).
- Assign due dates to tasks.
- Track development progress through task statuses.
- Manage task assignments based on user roles.

### 📌 Kanban Board
- Visualize tasks across different development stages.
- Organize tasks into workflow columns.
- Track task progress through a structured board interface.

### 🧪 Testing & Bug Reporting
- Assign testers to specific tasks.
- Track testing progress using testing statuses.
- Report bugs with descriptions and severity levels.
- Manage and review reported issues.

### 📊 Interactive Dashboard
- View project and task-related statistics.
- Visualize task distribution through charts.
- Monitor overall project progress.

## 👥 User Roles

TaskForge supports four different user roles with specific permissions:

- **Project Manager:** Creates projects, manages project members, and oversees project tasks.
- **Team Lead:** Creates and manages tasks within assigned projects.
- **Developer:** Views project tasks and updates the development status and description of assigned tasks.
- **Tester:** Views assigned tasks, updates testing statuses, and reports bugs .

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JWT, bcrypt |
| API | RESTful APIs |
| Tools | Git, GitHub, VS Code, Postman |

## 🔒 Security
- Passwords are hashed before being stored in the database.
- JWT is used for authenticated API requests.
- Protected routes restrict unauthorized access.
- Role-based permissions control access to application features.
- Environment variables are used to store sensitive configuration details.

## 🔮 Future Enhancements
- Real-time team messaging.
- Email notifications for task assignments and project updates.
- Enhanced project analytics and reporting.
- Improved user interface and experience.