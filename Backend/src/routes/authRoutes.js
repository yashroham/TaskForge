const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    registerUser,
    loginUser
} = require("../controllers/authController");

// Authentication routes
router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected profile route
router.get("/profile", protect, (req, res) => {
    return res.status(200).json({
        message: "Profile accessed successfully",
        user: req.user
    });
});

module.exports = router;