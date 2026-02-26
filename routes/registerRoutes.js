const express = require("express");
const blogController = require("../controllers/registerController");

const router = express.Router();

router.get("/", blogController.registerUser);

router.post("/", blogController.getRegister);

module.exports = router;
