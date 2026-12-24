
const pool = require("../config/db");

// Get dashboard data for the logged-in user
const getDashboard = async (req, res) => {
    try {
        const userId = req.user.id;

        // Projects the user belongs to or manages
        const accessibleProjects = `
            WITH accessible_projects AS (
                SELECT DISTINCT p.id
                FROM projects p
                LEFT JOIN project_members pm
                    ON pm.project_id = p.id
                WHERE pm.user_id = $1
                   OR p.manager_id = $1
            )
        `;

        // 1. Summary statistics
        const summaryQuery = await pool.query(
            accessibleProjects + `
                SELECT
                    COUNT(DISTINCT ap.id)::int AS total_projects,
                    COUNT(t.id)::int AS total_tasks,

                    COUNT(t.id) FILTER (
                        WHERE t.status = 'In Progress'
                    )::int AS in_progress_tasks,

                    COUNT(t.id) FILTER (
                        WHERE t.status = 'Done'
                    )::int AS completed_tasks,

                    COUNT(t.id) FILTER (
                        WHERE t.due_date < CURRENT_DATE
                        AND t.status <> 'Done'
                    )::int AS overdue_tasks

                FROM accessible_projects ap
                LEFT JOIN tasks t
                    ON t.project_id = ap.id
            `,
            [userId]
        );

        // 2. Development task status breakdown
        const taskStatusQuery = await pool.query(
            accessibleProjects + `
                SELECT
                    t.status,
                    COUNT(*)::int AS count
                FROM accessible_projects ap
                JOIN tasks t
                    ON t.project_id = ap.id
                GROUP BY t.status
                ORDER BY t.status
            `,
            [userId]
        );

        // 3. Testing status breakdown
        const testingStatusQuery = await pool.query(
            accessibleProjects + `
                SELECT
                    t.testing_status,
                    COUNT(*)::int AS count
                FROM accessible_projects ap
                JOIN tasks t
                    ON t.project_id = ap.id
                GROUP BY t.testing_status
                ORDER BY t.testing_status
            `,
            [userId]
        );

        // 4. Five most recent projects
        const recentProjectsQuery = await pool.query(
            accessibleProjects + `
                SELECT
                    p.id,
                    p.name,
                    p.description,
                    p.created_at,
                    COUNT(t.id)::int AS total_tasks

                FROM accessible_projects ap
                JOIN projects p
                    ON p.id = ap.id
                LEFT JOIN tasks t
                    ON t.project_id = p.id

                GROUP BY p.id
                ORDER BY p.created_at DESC
                LIMIT 5
            `,
            [userId]
        );

        // 5. Tasks assigned to the logged-in user
        const myTasksQuery = await pool.query(
            accessibleProjects + `
                SELECT
                    t.id,
                    t.title,
                    t.status,
                    t.priority,
                    t.due_date,
                    t.testing_status,
                    p.name AS project_name

                FROM tasks t
                JOIN accessible_projects ap
                    ON ap.id = t.project_id
                JOIN projects p
                    ON p.id = t.project_id

                WHERE t.assigned_to = $1
                ORDER BY t.updated_at DESC
                LIMIT 6
            `,
            [userId]
        );

        // 6. Five most recent bug reports in accessible projects
        const recentBugReportsQuery = await pool.query(
            accessibleProjects + `
                SELECT
                    br.id,
                    br.title,
                    br.severity,
                    br.status,
                    br.created_at,
                    t.title AS task_title,
                    u.name AS reported_by

                FROM bug_reports br
                JOIN tasks t
                    ON t.id = br.task_id
                JOIN accessible_projects ap
                    ON ap.id = t.project_id
                JOIN users u
                    ON u.id = br.reported_by

                ORDER BY br.created_at DESC
                LIMIT 5
            `,
            [userId]
        );

        return res.status(200).json({
            message: "Dashboard data retrieved successfully",

            summary: summaryQuery.rows[0],

            taskStatus: taskStatusQuery.rows,

            testingStatus: testingStatusQuery.rows,

            recentProjects: recentProjectsQuery.rows,

            myTasks: myTasksQuery.rows,

            recentBugReports: recentBugReportsQuery.rows
        });

    } catch (error) {
        console.error("Get Dashboard Error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

module.exports = {
    getDashboard
};
