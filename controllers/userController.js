const User = require('../models/userModel');
const jwt = require('jsonwebtoken');
const bcrypt = require("bcrypt");
const cloudinary = require("../config/cloudinary");


// REGISTER
exports.userRegister = async (req, res) => {
  console.log("inside Register function");

  const { username, email, password, role } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      role: role.toLowerCase(), 
      authProvider: "local"
    });

    await newUser.save();

    res.status(201).json({
      message: "Registration successful"
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Registration failed"
    });
  }
};



// LOGIN

exports.userLogin = async (req, res) => {
  console.log("inside login function");
  const { email, password } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    if (!existingUser) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, existingUser.password);
    if (!isMatch) return res.status(401).json({ message: "Password mismatch!" });

    const token = jwt.sign(
      { userMail: existingUser.email, role: existingUser.role },
      process.env.jwtkey
    );

    res.status(200).json({ message: "Login success", existingUser, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Login failed", error: err });
  }
};

// GOOGLE LOGIN

exports.googleLogin = async (req, res) => {
  const { username, email, profile } = req.body;

  try {
    if (!email) return res.status(400).json({ message: "Email is required" });

    let user = await User.findOne({ email });
    if (!user) {
      user = new User({
        username,
        email,
        profile,
        authProvider: "google",
        role: "investor" // default role
      });
      await user.save();
    }

    const token = jwt.sign(
      { userMail: user.email, role: user.role },
      process.env.jwtkey
    );

    res.status(200).json({ message: "Login success", existingUser: user, token });
  } catch (err) {
    console.error("Google login error:", err);
    res.status(500).json({ message: "Google login failed", error: err });
  }
};
// GET USER
exports.getUser = async (req, res) => {
  try {
    const email = req.payload; // set in jwtMiddleware

    const user = await User.findOne({ email })

    if (!user) {
      return res.status(404).json("User not found");
    }

    res.status(200).json(user);
  } catch (err) {
    res.status(500).json("Server error: " + err);
  }
};
// UPDATE USER
// exports.updateUser = async (req, res) => {
//   console.log("inside update user");

//   try {
//     const { username, password, bio, farmName, location, aboutFarm } = req.body;
//     const email = req.payload;
//     const profileFile = req.file ? req.file.filename : null;

//     const updateData = {};

//     if (username) updateData.username = username;
//     if (bio) updateData.bio = bio;
//     if (farmName) updateData.farmName = farmName;
//     if (location) updateData.location = location;
//     if (aboutFarm) updateData.aboutFarm = aboutFarm;

//     if (profileFile) updateData.profile = profileFile;
//     if (password) updateData.password = await bcrypt.hash(password, 10);

//     const updatedUser = await User.findOneAndUpdate(
//       { email },
//       { $set: updateData },   
//       { new: true }
//     );

//     if (!updatedUser) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     res.status(200).json({
//       message: "Updated Successfully",
//       user: updatedUser
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: "Update failed", error: err });
//   }
// };
exports.updateUser = async (req, res) => {
  console.log("inside update user");

  try {
    const { username, password, bio, farmName, location, aboutFarm } = req.body;
    const email = req.payload;

    const updateData = {};

    if (username) updateData.username = username;
    if (bio) updateData.bio = bio;
    if (farmName) updateData.farmName = farmName;
    if (location) updateData.location = location;
    if (aboutFarm) updateData.aboutFarm = aboutFarm;

    // ✅ Cloudinary profile image
    if (req.file) {
      updateData.profile = req.file.path; // full cloudinary URL
    }

    // ✅ Hash password only if provided
    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const updatedUser = await User.findOneAndUpdate(
      { email },
      { $set: updateData },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      message: "Updated Successfully",
      user: updatedUser,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Update failed", error: err.message });
  }
};
// GET ADMIN
exports.getAdmin = async (req, res) => {
  try {
    const admin = await User.findOne({ role: "Admin" });
    res.status(200).json(admin);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// exports.updateAdmin = async (req, res) => {
//   console.log("inside update admin");

//   try {
//     const { username, password } = req.body;
//     const email = req.payload;
//     const profileFile = req.file ? req.file.filename : null;

//     const updateData = {};

//     if (username) updateData.username = username;


//     // if (profileFile) updateData.profile = profileFile;
//      if (req.file) {
//       updateData.profile = req.file.path; // full Cloudinary URL
//     }
//     if (password) updateData.password = await bcrypt.hash(password, 10);

//     const updatedAdmin = await User.findOneAndUpdate(
//       { email },
//       { $set: updateData }, 
//       { new: true }
//     );

//     if (!updatedAdmin) {
//       return res.status(404).json({ message: "Admin not found" });
//     }

//     res.status(200).json({
//       message: "Updated Successfully",
//       user: updatedAdmin
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: "Update failed", error: err });
//   }
// };

//get all users except admin

exports.getUsers= async (req, res) => {
  try {
  
    const allUsers = await User.find({role:{$ne:"Admin"}})
     res.status(200).json(allUsers)
  }
  catch(err){
      res.status(500).json("error "+err)
  }
}

// controllers/userController.js
exports.updateFarmer = async (req, res) => {
  try {
    const { userId, status } = req.body;

    if (!userId || !status) {
      return res.status(400).json("userId and status are required");
    }

    const allowedStatus = ["pending", "verified", "reported"];
    if (!allowedStatus.includes(status)) {
      return res.status(400).json("Invalid status value");
    }

    const farmer = await User.findById(userId);

    if (!farmer || farmer.role !== "farmer") { 
      return res.status(404).json("Farmer not found");
    }

    farmer.status = status;
    await farmer.save();

    res.status(200).json({
      message: `Farmer ${status} successfully`,
      farmer,
    });
  } catch (err) {
    console.error("UPDATE FARMER ERROR:", err);
    res.status(500).json(err.message);
  }
};




