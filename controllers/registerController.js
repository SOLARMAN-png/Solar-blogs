const register = require("../models/register");

// register new user
const registerUser = async (req, res) => {
  try {
    const newUser = new register({
      // fullName: req.body.fullName,
      email: req.body.email,
      username: req.body.username,
      password: req.body.password,
    });
    await newUser.save();
    res.status(201).json(newUser);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Get all new register
const getRegister = async (req, res) => {
  try {
    const register = await register.find();
    res.json(register);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { registerUser, getRegister };
