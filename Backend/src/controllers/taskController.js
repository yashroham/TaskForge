
const pool = require("../config/db");

// Check whether a user with a particular role belongs to a project
const validateProjectAssignee = async (projectId, userId, role) => {
    const result = await pool.query(
        `SELECT pm.id
         FROM project_members pm
         INNER JOIN users u ON u.id = pm.user_id
         WHERE pm.project_id = $1
         AND pm.user_id = $2
         AND u.role = $3`,
        [projectId, userId, role]
    );

    return result.rows.length > 0;
};


// Get all tasks belonging to a project
const getProjectTasks = async (req, res) => {
    try {
        const { projectId } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        if (!Number.isInteger(Number(projectId)) || Number(projectId) <= 0) {
            return res.status(400).json({ message: "Invalid project ID" });
        }

        const memberResult = await pool.query(
            `SELECT id FROM project_members
             WHERE project_id = $1 AND user_id = $2`,
            [projectId, userId]
        );

        if (memberResult.rows.length === 0) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        const result = await pool.query(
            `SELECT
                t.*,
                developer.name AS assigned_to_name,
                tester.name AS tester_name
             FROM tasks t
             LEFT JOIN users developer ON t.assigned_to = developer.id
             LEFT JOIN users tester ON t.tester_id = tester.id
             WHERE t.project_id = $1
             AND ($2 <> 'tester' OR t.tester_id = $3)
             ORDER BY t.id DESC`,
            [projectId, userRole, userId]
        );

        return res.status(200).json({
            message: "Tasks retrieved successfully",
            tasks: result.rows
        });

    } catch (error) {
        console.error("Get project tasks error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};


// Update task
const updateTask = async (req, res) => {
    try {
        const { taskId } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        let {
            title,
            description,
            status,
            priority,
            assignedTo,
            testerId,
            dueDate,
            testingStatus
        } = req.body;

        if (!Number.isInteger(Number(taskId)) || Number(taskId) <= 0) {
            return res.status(400).json({ message: "Invalid task ID" });
        }

        const taskResult = await pool.query(
            "SELECT * FROM tasks WHERE id = $1",
            [taskId]
        );

        if (taskResult.rows.length === 0) {
            return res.status(404).json({ message: "Task not found" });
        }

        const task = taskResult.rows[0];

        const memberResult = await pool.query(
            `SELECT id FROM project_members
             WHERE project_id = $1 AND user_id = $2`,
            [task.project_id, userId]
        );

        if (memberResult.rows.length === 0) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        let allowedFields = [];

        if (userRole === "project_manager" || userRole === "team_lead") {
            allowedFields = [
                "title",
                "description",
                "status",
                "priority",
                "assignedTo",
                "testerId",
                "dueDate"
            ];

        } else if (userRole === "developer") {
            if (Number(task.assigned_to) !== Number(userId)) {
                return res.status(403).json({
                    message: "You can update only your assigned tasks"
                });
            }

            allowedFields = ["description", "status"];

        } else if (userRole === "tester") {
            if (Number(task.tester_id) !== Number(userId)) {
                return res.status(403).json({
                    message: "You can test only tasks assigned to you"
                });
            }

            allowedFields = ["testingStatus"];

        } else {
            return res.status(403).json({
                message: "You are not authorized to update tasks"
            });
        }

        const submittedFields = Object.keys(req.body);

        if (submittedFields.length === 0) {
            return res.status(400).json({
                message: "No fields provided for update"
            });
        }

        const invalidFields = submittedFields.filter(
            field => !allowedFields.includes(field)
        );

        if (invalidFields.length > 0) {
            return res.status(403).json({
                message: "You are not allowed to update: " +
                    invalidFields.join(", ")
            });
        }

        // Normalize empty assignment values
        if (assignedTo === "") assignedTo = null;
        if (testerId === "") testerId = null;

        // Validate title
        if (
            title !== undefined &&
            (typeof title !== "string" || !title.trim())
        ) {
            return res.status(400).json({
                message: "Task title cannot be empty"
            });
        }

        // Validate description
        if (
            description !== undefined &&
            description !== null &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                message: "Description must be text"
            });
        }

        // Validate development status
        const allowedStatuses = ["Todo", "In Progress", "Done"];

        if (status !== undefined && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid development status"
            });
        }

        // Validate testing status
        const allowedTestingStatuses = [
            "Not Tested",
            "Testing",
            "Failed",
            "Passed"
        ];

        if (
            testingStatus !== undefined &&
            !allowedTestingStatuses.includes(testingStatus)
        ) {
            return res.status(400).json({
                message: "Invalid testing status"
            });
        }

        // Validate priority
        const allowedPriorities = ["Low", "Medium", "High"];

        if (priority !== undefined && !allowedPriorities.includes(priority)) {
            return res.status(400).json({
                message: "Invalid priority"
            });
        }

        // Validate developer assignment
        if (assignedTo !== undefined && assignedTo !== null) {
            if (
                !Number.isInteger(Number(assignedTo)) ||
                Number(assignedTo) <= 0
            ) {
                return res.status(400).json({
                    message: "Invalid developer ID"
                });
            }

            const validDeveloper = await validateProjectAssignee(
                task.project_id,
                assignedTo,
                "developer"
            );

            if (!validDeveloper) {
                return res.status(400).json({
                    message: "Assigned developer must be a developer in this project"
                });
            }
        }

        // Validate tester assignment
        if (testerId !== undefined && testerId !== null) {
            if (
                !Number.isInteger(Number(testerId)) ||
                Number(testerId) <= 0
            ) {
                return res.status(400).json({
                    message: "Invalid tester ID"
                });
            }

            const validTester = await validateProjectAssignee(
                task.project_id,
                testerId,
                "tester"
            );

            if (!validTester) {
                return res.status(400).json({
                    message: "Assigned tester must be a tester in this project"
                });
            }
        }

        // Validate due date
        if (
            dueDate !== undefined &&
            dueDate !== null &&
            (
                typeof dueDate !== "string" ||
                isNaN(Date.parse(dueDate))
            )
        ) {
            return res.status(400).json({
                message: "Please provide a valid due date"
            });
        }

        const result = await pool.query(
            `UPDATE tasks
             SET title = CASE WHEN $1 THEN $2 ELSE title END,
                 description = CASE WHEN $3 THEN $4 ELSE description END,
                 status = CASE WHEN $5 THEN $6 ELSE status END,
                 priority = CASE WHEN $7 THEN $8 ELSE priority END,
                 assigned_to = CASE WHEN $9 THEN $10 ELSE assigned_to END,
                 due_date = CASE WHEN $11 THEN $12 ELSE due_date END,
                 testing_status = CASE WHEN $13 THEN $14 ELSE testing_status END,
                 tester_id = CASE WHEN $15 THEN $16 ELSE tester_id END
             WHERE id = $17
             RETURNING *`,
            [
                title !== undefined,
                title !== undefined ? title.trim() : null,

                description !== undefined,
                description,

                status !== undefined,
                status,

                priority !== undefined,
                priority,

                assignedTo !== undefined,
                assignedTo,

                dueDate !== undefined,
                dueDate,

                testingStatus !== undefined,
                testingStatus,

                testerId !== undefined,
                testerId,

                taskId
            ]
        );

        return res.status(200).json({
            message: "Task updated successfully",
            task: result.rows[0]
        });

    } catch (error) {
        console.error("Update task error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};


// Delete task
const deleteTask = async (req, res) => {
    try {
        const { taskId } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        if (userRole !== "project_manager" && userRole !== "team_lead") {
            return res.status(403).json({
                message: "Only Project Managers and Team Leads can delete tasks"
            });
        }

        if (!Number.isInteger(Number(taskId)) || Number(taskId) <= 0) {
            return res.status(400).json({ message: "Invalid task ID" });
        }

        const taskResult = await pool.query(
            "SELECT * FROM tasks WHERE id = $1",
            [taskId]
        );

        if (taskResult.rows.length === 0) {
            return res.status(404).json({ message: "Task not found" });
        }

        const task = taskResult.rows[0];

        const memberResult = await pool.query(
            `SELECT id FROM project_members
             WHERE project_id = $1 AND user_id = $2`,
            [task.project_id, userId]
        );

        if (memberResult.rows.length === 0) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        await pool.query(
            "DELETE FROM tasks WHERE id = $1",
            [taskId]
        );

        return res.status(200).json({
            message: "Task deleted successfully"
        });

    } catch (error) {
        console.error("Delete task error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};


// Create task
const createTask = async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        let {
            projectId,
            title,
            description,
            assignedTo,
            testerId,
            priority,
            dueDate
        } = req.body;

        if (userRole !== "project_manager" && userRole !== "team_lead") {
            return res.status(403).json({
                message: "Only Project Managers and Team Leads can create tasks"
            });
        }

        if (
            !projectId ||
            !Number.isInteger(Number(projectId)) ||
            Number(projectId) <= 0 ||
            typeof title !== "string" ||
            !title.trim()
        ) {
            return res.status(400).json({
                message: "Valid project ID and task title are required"
            });
        }

        if (description !== undefined && description !== null &&
            typeof description !== "string") {
            return res.status(400).json({
                message: "Description must be text"
            });
        }

        if (assignedTo === "") assignedTo = null;
        if (testerId === "") testerId = null;

        const allowedPriorities = ["Low", "Medium", "High"];

        if (priority !== undefined && !allowedPriorities.includes(priority)) {
            return res.status(400).json({
                message: "Priority must be Low, Medium or High"
            });
        }

        if (
            dueDate !== undefined &&
            dueDate !== null &&
            (
                typeof dueDate !== "string" ||
                isNaN(Date.parse(dueDate))
            )
        ) {
            return res.status(400).json({
                message: "Please provide a valid due date"
            });
        }

        const projectResult = await pool.query(
            `SELECT id FROM project_members
             WHERE project_id = $1 AND user_id = $2`,
            [projectId, userId]
        );

        if (projectResult.rows.length === 0) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        if (assignedTo !== undefined && assignedTo !== null) {
            if (
                !Number.isInteger(Number(assignedTo)) ||
                Number(assignedTo) <= 0
            ) {
                return res.status(400).json({
                    message: "Invalid developer ID"
                });
            }

            const validDeveloper = await validateProjectAssignee(
                projectId,
                assignedTo,
                "developer"
            );

            if (!validDeveloper) {
                return res.status(400).json({
                    message: "Assigned developer must be a developer in this project"
                });
            }
        }

        if (testerId !== undefined && testerId !== null) {
            if (
                !Number.isInteger(Number(testerId)) ||
                Number(testerId) <= 0
            ) {
                return res.status(400).json({
                    message: "Invalid tester ID"
                });
            }

            const validTester = await validateProjectAssignee(
                projectId,
                testerId,
                "tester"
            );

            if (!validTester) {
                return res.status(400).json({
                    message: "Assigned tester must be a tester in this project"
                });
            }
        }

        const result = await pool.query(
            `INSERT INTO tasks
             (project_id, title, description, assigned_to, tester_id,
              priority, due_date, created_by)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
                projectId,
                title.trim(),
                description || null,
                assignedTo || null,
                testerId || null,
                priority || "Medium",
                dueDate || null,
                userId
            ]
        );

        return res.status(201).json({
            message: "Task created successfully",
            task: result.rows[0]
        });

    } catch (error) {
        console.error("Create task error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};


// Create bug report
const createBugReport = async (req, res) => {
    try {
        const { taskId } = req.params;
        const userId = req.user.id;

        if (req.user.role !== "tester") {
            return res.status(403).json({
                message: "Only testers can report bugs"
            });
        }

        if (!Number.isInteger(Number(taskId)) || Number(taskId) <= 0) {
            return res.status(400).json({ message: "Invalid task ID" });
        }

        const { title, description, severity } = req.body;

        if (
            typeof title !== "string" ||
            !title.trim() ||
            typeof description !== "string" ||
            !description.trim()
        ) {
            return res.status(400).json({
                message: "Bug title and description are required"
            });
        }

        const allowedSeverities = ["Low", "Medium", "High", "Critical"];

        if (severity !== undefined && !allowedSeverities.includes(severity)) {
            return res.status(400).json({
                message: "Invalid bug severity"
            });
        }

        const taskResult = await pool.query(
            `SELECT id, project_id, tester_id
             FROM tasks
             WHERE id = $1`,
            [taskId]
        );

        if (taskResult.rows.length === 0) {
            return res.status(404).json({ message: "Task not found" });
        }

        const task = taskResult.rows[0];

        const memberResult = await pool.query(
            `SELECT id FROM project_members
             WHERE project_id = $1 AND user_id = $2`,
            [task.project_id, userId]
        );

        if (memberResult.rows.length === 0) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        if (Number(task.tester_id) !== Number(userId)) {
            return res.status(403).json({
                message: "You can report bugs only for tasks assigned to you"
            });
        }

        const result = await pool.query(
            `INSERT INTO bug_reports
             (task_id, reported_by, title, description, severity)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [
                taskId,
                userId,
                title.trim(),
                description.trim(),
                severity || "Medium"
            ]
        );

        return res.status(201).json({
            message: "Bug reported successfully",
            bug: result.rows[0]
        });

    } catch (error) {
        console.error("Create bug report error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};


// Get bug reports for a task
const getTaskBugReports = async (req, res) => {
    try {
        const { taskId } = req.params;
        const userId = req.user.id;

        if (!Number.isInteger(Number(taskId)) || Number(taskId) <= 0) {
            return res.status(400).json({ message: "Invalid task ID" });
        }

        const taskResult = await pool.query(
            `SELECT id, project_id
             FROM tasks
             WHERE id = $1`,
            [taskId]
        );

        if (taskResult.rows.length === 0) {
            return res.status(404).json({ message: "Task not found" });
        }

        const memberResult = await pool.query(
            `SELECT id FROM project_members
             WHERE project_id = $1 AND user_id = $2`,
            [taskResult.rows[0].project_id, userId]
        );

        if (memberResult.rows.length === 0) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        const result = await pool.query(
            `SELECT
                br.*,
                u.name AS reporter_name
             FROM bug_reports br
             INNER JOIN users u ON br.reported_by = u.id
             WHERE br.task_id = $1
             ORDER BY br.created_at DESC`,
            [taskId]
        );

        return res.status(200).json({
            message: "Bug reports retrieved successfully",
            bugs: result.rows
        });

    } catch (error) {
        console.error("Get bug reports error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};


module.exports = {
    createTask,
    getProjectTasks,
    updateTask,
    deleteTask,
    createBugReport,
    getTaskBugReports
};
