
const express = require("express");
const router = express.Router();

const {
    createProject,
    getProjects,
    addProjectMember,
    removeProjectMember,
    getProjectMembers,
    getAvailableUsers
} = require("../controllers/projectController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// Create project - Project Manager only
router.post(
    "/",
    protect,
    authorize("project_manager"),
    createProject
);

// Retrieve projects - all authenticated users
router.get(
    "/",
    protect,
    getProjects
);

// Add project member - Project Manager only
router.post(
    "/:id/members",
    protect,
    authorize("project_manager"),
    addProjectMember
);

// Remove project member - Project Manager only
router.delete(
    "/:id/members/:userId",
    protect,
    authorize("project_manager"),
    removeProjectMember
);

// Get project members
router.get(
    "/:id/members",
    protect,
    getProjectMembers
);

// Get users available to add to a project
router.get(
    "/:id/available-users",
    protect,
    authorize("project_manager"),
    getAvailableUsers
);

module.exports = router;
