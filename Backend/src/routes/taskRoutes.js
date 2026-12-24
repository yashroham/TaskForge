
const express = require("express");
const router = express.Router();

const {
    createTask,
    getProjectTasks,
    updateTask,
    deleteTask,
    createBugReport,
    getTaskBugReports
} = require("../controllers/taskController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// Create task - Project Manager and Team Lead
router.post(
    "/",
    protect,
    authorize("project_manager", "team_lead"),
    createTask
);

// View tasks - all project members
router.get(
    "/:projectId",
    protect,
    authorize("project_manager", "team_lead", "developer", "tester"),
    getProjectTasks
);

// Update task - permissions checked in controller
router.put(
    "/:taskId",
    protect,
    authorize("project_manager", "team_lead", "developer", "tester"),
    updateTask
);

// Delete task - Project Manager and Team Lead
router.delete(
    "/:taskId",
    protect,
    authorize("project_manager", "team_lead"),
    deleteTask
);

// Report bug - Tester only
router.post(
    "/:taskId/bugs",
    protect,
    authorize("tester"),
    createBugReport
);

// View bug reports - all project members
router.get(
    "/:taskId/bugs",
    protect,
    authorize("project_manager", "team_lead", "developer", "tester"),
    getTaskBugReports
);

module.exports = router;
