const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();

const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser
} = require('../controllers/userController');

// Setup multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = file.fieldname + '-' + Date.now() + ext;
    cb(null, name);
  }
});
const upload = multer({ storage });

router.get('/', getUsers);
router.get('/:id', getUser);
router.post('/', upload.single('image'), createUser);
router.patch('/:id', upload.single('image'), updateUser);
router.delete('/:id', deleteUser);

module.exports = router;
