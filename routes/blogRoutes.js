const express = require("express");
const router = express.Router();
const blogController = require("../controllers/blogController");

// List all blogs
router.get("/", blogController.blog_index);

// Show create blog form
router.get("/create", blogController.blog_create_get);

// Handle blog creation
router.post("/create", blogController.blog_create_post);

// Show blog details
router.get("/:id", blogController.blog_details);

// Delete a blog
router.delete("/:id", blogController.blog_delete);

module.exports = router;
