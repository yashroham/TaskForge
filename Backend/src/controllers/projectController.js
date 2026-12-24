
const pool = require("../config/db");

// Create project
const createProject = async (req, res) => {
    let client;

    try {
const { name, description } = req.body;
const managerId = req.user.id;

// Only Project Managers can create projects
if (req.user.role !== "project_manager") {
    return res.status(403).json({
        message: "Only Project Managers can create projects"
    });
}

        // Validate project name
        if (
            typeof name !== "string" ||
            !name.trim()
        ) {
            return res.status(400).json({
                message: "Project name is required"
            });
        }

        if (description !== undefined &&
            description !== null &&
            typeof description !== "string") {
            return res.status(400).json({
                message: "Description must be text"
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");

        // Create project
        const result = await client.query(
            `INSERT INTO projects
             (name, description, manager_id)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [
                name.trim(),
                description?.trim() || null,
                managerId
            ]
        );

        const project = result.rows[0];

        // Add manager as a project member
        await client.query(
            `INSERT INTO project_members
             (project_id, user_id)
             VALUES ($1, $2)`,
            [project.id, managerId]
        );

        await client.query("COMMIT");

        return res.status(201).json({
            message: "Project created successfully",
            project
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK");
        }

        console.error("Create project error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// Get user's projects

const getProjects = async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(
            `SELECT DISTINCT
                p.id,
                p.name,
                p.description,
                p.manager_id,
                p.created_at
             FROM projects p
             LEFT JOIN project_members pm
             ON p.id = pm.project_id
             WHERE p.manager_id = $1
                OR pm.user_id = $1
             ORDER BY p.created_at DESC`,
            [userId]
        );

        return res.status(200).json({
            message: "Projects retrieved successfully",
            projects: result.rows
        });

    } catch (error) {
        console.error("Get projects error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};



// Add project member
const addProjectMember = async (req, res) => {
    try {
        const projectId = req.params.id;
        const { userId } = req.body;
        const managerId = req.user.id;

        // Validate project ID
        if (
            !Number.isInteger(Number(projectId)) ||
            Number(projectId) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        // Validate user ID
        if (
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0
        ) {
            return res.status(400).json({
                message: "Valid userId is required"
            });
        }

        // Check project ownership
        const projectResult = await pool.query(
            `SELECT id FROM projects
             WHERE id = $1 AND manager_id = $2`,
            [projectId, managerId]
        );

        if (projectResult.rows.length === 0) {
            return res.status(404).json({
                message: "Project not found or you are not its manager"
            });
        }

        // Check whether user exists
        const userResult = await pool.query(
            `SELECT id FROM users WHERE id = $1`,
            [userId]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Add member
        const result = await pool.query(
            `INSERT INTO project_members
             (project_id, user_id)
             VALUES ($1, $2)
             ON CONFLICT (project_id, user_id)
             DO NOTHING
             RETURNING *`,
            [projectId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(409).json({
                message: "User is already a project member"
            });
        }

        return res.status(201).json({
            message: "Team member added successfully",
            member: result.rows[0]
        });

    } catch (error) {
        console.error("Add project member error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};


// Remove project member
const removeProjectMember = async (req, res) => {
    try {
        const projectId = req.params.id;
        const userId = req.params.userId;
        const managerId = req.user.id;

        // Validate IDs
        if (
            !Number.isInteger(Number(projectId)) ||
            Number(projectId) <= 0 ||
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid project ID or user ID"
            });
        }

        // Check project ownership
        const projectResult = await pool.query(
            `SELECT id FROM projects
             WHERE id = $1 AND manager_id = $2`,
            [projectId, managerId]
        );

        if (projectResult.rows.length === 0) {
            return res.status(404).json({
                message: "Project not found or you are not its manager"
            });
        }

        // Prevent removing the project manager
        if (Number(userId) === Number(managerId)) {
            return res.status(400).json({
                message: "Project manager cannot be removed"
            });
        }

        // Remove member
        const result = await pool.query(
            `DELETE FROM project_members
             WHERE project_id = $1 AND user_id = $2
             RETURNING *`,
            [projectId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Team member not found in this project"
            });
        }

        return res.status(200).json({
            message: "Team member removed successfully"
        });

    } catch (error) {
        console.error("Remove project member error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

// Get project members
const getProjectMembers = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        // Verify that the requesting user belongs to this project
        const membership = await pool.query(
            `SELECT id
             FROM project_members
             WHERE project_id = $1 AND user_id = $2`,
            [id, userId]
        );

        if (membership.rows.length === 0) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        const result = await pool.query(
            `SELECT
                u.id,
                u.name,
                u.email,
                u.role
             FROM project_members pm
             INNER JOIN users u ON pm.user_id = u.id
             WHERE pm.project_id = $1
             ORDER BY u.name ASC`,
            [id]
        );

        return res.status(200).json({
            message: "Project members retrieved successfully",
            members: result.rows
        });

    } catch (error) {
        console.error("Get project members error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

// Get users who can be added to a project
const getAvailableUsers = async (req, res) => {
    try {
        const { id } = req.params;
        const managerId = req.user.id;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        // Only the project's manager can retrieve available users
        const project = await pool.query(
            `SELECT id FROM projects
             WHERE id = $1 AND manager_id = $2`,
            [id, managerId]
        );

        if (project.rows.length === 0) {
            return res.status(403).json({
                message: "You are not the manager of this project"
            });
        }

        const result = await pool.query(
            `SELECT u.id, u.name, u.email, u.role
             FROM users u
             WHERE u.role IN ('team_lead', 'developer', 'tester')
             AND NOT EXISTS (
                 SELECT 1
                 FROM project_members pm
                 WHERE pm.project_id = $1
                 AND pm.user_id = u.id
             )
             ORDER BY u.name ASC`,
            [id]
        );

        return res.status(200).json({
            users: result.rows
        });

    } catch (error) {
        console.error("Get available users error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

module.exports = {
    createProject,
    getProjects,
    addProjectMember,
    removeProjectMember,
    getProjectMembers,
    getAvailableUsers
};
