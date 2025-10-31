// routes/courseRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

const {
  getCourses,
  getCourse,
  createCourse,
  deleteCourse,
  updateCourse,
  addModule,
  uploadVideoToModule,
  removeVideoFromModule,
} = require('../controllers/courseController');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname),
});
const upload = multer({ storage });

router.get('/', getCourses);
router.get('/:id', getCourse);
router.post('/', upload.any(), createCourse);
router.put('/:id', upload.any(), updateCourse);
router.delete('/:id', deleteCourse);

router.post('/:id/modules', addModule);

// Uploading one video per module
router.post(
  '/:courseId/modules/:moduleId/videos',
  upload.single('video'),
  uploadVideoToModule
);

router.delete(
  '/:courseId/modules/:moduleId/videos/:videoId',
  removeVideoFromModule
);

module.exports = router;
