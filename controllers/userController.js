const User = require("../models/User");

// Create new user
const createUser = async (req, res) => {
  try {
    return console.log("PAYLOAD", req.body);

    const user = new User({
      fullName: req.body.title,
      email: req.body["profile-email"],
      gender: req.body.gender,
      age: req.body.age,
      bio: req.body.bio,
      profilePicture: req.body["profile-picture"],
    });
    await user.save();
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Get all users
const getUsers = async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Display a user's profile by ID
const profile_display = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).render("404", { title: "Profile Not Found" });
    }
    res.render("profileDisplay", { user });
  } catch (err) {
    res.status(500).send("Server error");
  }
};

module.exports = { createUser, getUsers, profile_display };
