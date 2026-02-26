const express = require("express");
const { createUser, getUsers } = require("../controllers/userController");
const router = express.Router();

// POST /users - Create a user
router.post("/createProfile", createUser);

// GET /users - Get all users
router.get("/createProfile", getUsers);

module.exports = router;
