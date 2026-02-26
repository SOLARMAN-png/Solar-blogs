// load environment variables as early as possible
require("dotenv").config();

const session = require("express-session");
const bcrypt = require("bcrypt");
const express = require("express");
const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoutes");
const blogRoutes = require("./routes/blogRoutes");
const registerRoutes = require("./routes/registerRoutes");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const app = express();
const PORT = process.env.PORT || 4000;

const sendEmail = async (toEmail, subject, htmlContent) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const mailOptions = {
    from: "sanusitaiwo123@gmail.com",
    to: toEmail,
    subject: subject,
    html: htmlContent,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email sent successfully:", info.messageId);
    return true;
  } catch (error) {
    console.error("❌ Error sending email:", error.message);
    return false;
  }
};

// Connect to DB
connectDB();

// register view engine
app.set("view engine", "ejs");

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Serve static files
app.use(express.static("public"));
app.use(
  session({
    secret: "yourSecretKey", // replace with a secure secret
    resave: false, // don't save session if unmodified
    saveUninitialized: false, // don't create session until something stored
    cookie: {
      maxAge: 1000 * 60 * 60, // 1 hour
      secure: false, // set true if using https
    },
  }),
);

// Set storage engine
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage: storage });

// Home Routes
app.get("/", (req, res) => res.render("home", { title: "Home" }));

// Blog Routes
app.use("/blogs", blogRoutes);

const Blog = require("./models/blogModel");

app.get("/blogs", async (req, res) => {
  try {
    const blogs = await Blog.find().sort({ createdAt: -1 });
    res.render("blogs", { title: "All Blogs", blogs });
  } catch (err) {
    res.status(500).send("Error loading blogs");
  }
});

app.get("/blogs/:id", async (req, res) => {
  try {
    const Blog = require("./models/blogModel");
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).render("404", { title: "Blog Not Found" });
    }
    res.render("blogDetails", { blog, title: blog.title });
  } catch (err) {
    res.status(500).send("Server error");
  }
});

app.get("/blogs/create", (req, res) =>
  res.render("createBlog", { title: "createBlog" }),
);

// About route
app.get("/about", (req, res) => {
  res.render("about", { title: "About" });
});

// create profile routes
app.get("/createProfile", requireLogin, checkProfile, (req, res) => {
  res.render("createProfile", { title: "createProfile" });
});

app.post(
  "/createProfile",
  requireLogin,
  upload.single("profile-picture"),
  async (req, res) => {
    const User = require("./models/User");
    const profilePicPath = req.file ? "/uploads/" + req.file.filename : "";
    // Check if email matches session email
    if (req.body["profile-email"] !== req.session.userEmail) {
      return res.render("emailMismatch", { title: "Email Mismatch" });
    }
    // Check again for existing profile (in case of race condition)
    const existingProfile = await User.findOne({
      email: req.session.userEmail,
    });
    if (existingProfile) {
      return res.render("profileExists", {
        title: "Profile Exists",
        user: existingProfile,
      });
    }
    const user = new User({
      fullName: req.body.fullName,
      email: req.body["profile-email"],
      gender: req.body.gender,
      age: req.body.age,
      bio: req.body.bio,
      profilePicture: profilePicPath, // Save the uploaded file path
    });
    try {
      await user.save();
      res.redirect("/profileSuccess");
    } catch (err) {
      res.status(400).send(err.message);
    }
  },
);

app.get("/profile/:id", async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user)
    return res.status(404).render("404", { title: "Profile Not Found" });
  res.render("profileDisplay", { user });
});

app.get("/profile/:id/edit", async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user)
    return res.status(404).render("404", { title: "Profile Not Found" });
  res.render("editProfile", { user });
});

app.post(
  "/profile/:id/edit",
  upload.single("profile-picture"),
  async (req, res) => {
    const updateData = {
      fullName: req.body.fullName,
      email: req.body["profile-email"],
      gender: req.body.gender,
      age: req.body.age,
      bio: req.body.bio,
    };
    if (req.file) {
      updateData.profilePicture = "/uploads/" + req.file.filename;
    }
    await User.findByIdAndUpdate(req.params.id, updateData);
    res.render("editSuccess", { userId: req.params.id, title: "Edit Success" });
  },
);

// Register and Login Routes
const Register = require("./models/register");
app.post("/register", async (req, res) => {
  try {
    const newUser = new Register({
      username: req.body.username,
      email: req.body.email,
      password: req.body.password,
    });
    await newUser.save();
    res.redirect("/login");
  } catch (err) {
    res.status(400).send(err.message);
  }
});

app.get("/register", (req, res) => {
  res.render("register", { title: "create account" });
});

app.get("/login", (req, res) => {
  res.render("login", { title: "login" });
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await Register.findOne({ email });
    if (!user) {
      return res.status(401).render("failedLogin", { title: "Login Failed" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).render("failedLogin", { title: "Login Failed" });
    }
    req.session.userId = user._id;
    req.session.userEmail = user.email; // Store email in session
    res.redirect("/");
  } catch (err) {
    res.status(500).send("Server error");
  }
});

//  profile exists route
app.get("/profile-Exist", (req, res) => {
  res.render("profileExists", { title: "Profile Exists" });
});

app.get("/profileSuccess", (req, res) => {
  res.render("profileSuccess", { title: "Profile Success" });
});

app.get("/email-mismatch", (req, res) => {
  res.render("emailMismatch", { title: "Email Mismatch" });
});

function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.render("loginRequired", { title: "Login Required" });
  }
  next();
}

async function checkProfile(req, res, next) {
  const User = require("./models/User");
  const existingProfile = await User.findOne({ email: req.session.userEmail });
  if (existingProfile) {
    return res.render("profileExists", {
      title: "Profile Exists",
      user: existingProfile, // Pass the user object here
    });
  }
  next();
}

const User = require("./models/User");
const { profile } = require("console");

app.get("/profile/:id", async (req, res) => {
  const user = await User.findById(req.params.id);
  res.render("profileDisplay", { user });
});

// password recovery
app.get("/recoverPassword", (req, res) => {
  res.render("passwordRecovery", { title: "recover password" });
});

app.post("/recoverPassword", async (req, res) => {
  const { email } = req.body;
  const user = await Register.findOne({ email });
  if (!user) {
    return res.status(404).render("passwordRecovery", {
      error: "Email not found",
      title: "Password Recovery",
    });
  }
  const token = crypto.randomBytes(32).toString("hex");
  user.resetToken = token;
  user.resetTokenExpiry = Date.now() + 3600000; // 1 hour expiry
  await user.save();

  // Send email with reset link
  const resetLink = `http://localhost:4000/resetPassword/${token}`;
  const emailSent = await sendEmail(
    user.email,
    "Password Reset Request",
    `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Password Reset Request</h2>
      <p>Hello,</p>
      <p>We received a request to reset your password. Click the button below to reset it:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetLink}" style="background-color: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
          Reset Password
        </a>
      </div>
      <p style="color: #666; font-size: 14px;">
        This link will expire in 1 hour for security reasons.
      </p>
      <p style="color: #666; font-size: 14px;">
        If you didn't request this password reset, please ignore this email.
      </p>
    </div>
    `,
  );

  if (emailSent) {
    res.render("recoveryCode", {
      title: "Check your email for reset link",
    });
  } else {
    res.render("passwordRecovery", {
      error: "Failed to send email. Please try again.",
      title: "Password Recovery",
    });
  }
});

// Add route to handle the reset password form
app.get("/resetPassword/:token", async (req, res) => {
  const { token } = req.params;

  try {
    const user = await Register.findOne({
      resetToken: token,
      resetTokenExpiry: { $gt: Date.now() }, // Check if token hasn't expired
    });

    if (!user) {
      return res.render("passwordRecovery", {
        error: "Invalid or expired reset token",
        title: "Password Recovery",
      });
    }

    // Render reset password form
    res.render("resetPassword", {
      title: "Reset Password",
      token: token,
    });
  } catch (err) {
    res.status(500).send("Server error");
  }
});

// Handle the new password submission
app.post("/resetPassword/:token", async (req, res) => {
  const { token } = req.params;
  const { password, confirmPassword } = req.body;

  // Validate passwords match
  if (password !== confirmPassword) {
    return res.render("resetPassword", {
      error: "Passwords do not match",
      title: "Reset Password",
      token: token,
    });
  }

  try {
    const user = await Register.findOne({
      resetToken: token,
      resetTokenExpiry: { $gt: Date.now() },
    });

    if (!user) {
      return res.render("passwordRecovery", {
        error: "Invalid or expired reset token",
        title: "Password Recovery",
      });
    }

    // Assign plain password, let pre-save hook hash it
    user.password = password;
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    await user.save();

    // Render the resetSuccess.ejs page
    res.render("resetSuccess", {
      title: "Password Reset Successful",
    });
  } catch (err) {
    res.status(500).send("Server error");
  }
});

// 404 page
app.use((req, res) => {
  res.status(404).render("404", { title: "404" });
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
