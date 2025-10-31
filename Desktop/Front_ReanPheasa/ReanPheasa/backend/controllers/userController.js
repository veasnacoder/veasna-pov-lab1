const User = require('../models/userModel');
const fs = require('fs');
const path = require('path');

// GET all users
// GET all users where role is "student"
// GET all users or filtered by role
const getUsers = async (req, res) => {
  try {
    const role = req.query.role;
    const filter = role ? { role } : {}; // filter by role if provided

    const users = await User.find(filter).sort({ createdAt: -1 });
    res.status(200).json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};



// GET one user
const getUser = async (req, res) => {
  const { id } = req.params;
  try {
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.status(200).json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// CREATE new user
const createUser = async (req, res) => {
  try {
    const userData = req.body;
    if (req.file) {
      userData.image = req.file.filename;
    }
    const user = await User.create(userData);
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// UPDATE user
const updateUser = async (req, res) => {
  const { id } = req.params;
  try {
    const updates = req.body;
    if (req.file) {
      updates.image = req.file.filename;
    }
    const user = await User.findByIdAndUpdate(id, updates, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.status(200).json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// DELETE user
const deleteUser = async (req, res) => {
  const { id } = req.params;
  try {
    const user = await User.findByIdAndDelete(id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Optional: delete image file from uploads folder
    if (user.image) {
      const imagePath = path.join(__dirname, '..', 'uploads', user.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    res.status(200).json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

module.exports = {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
};
