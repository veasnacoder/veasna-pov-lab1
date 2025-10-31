const Course = require('../models/courseModel');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getCourses = async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });
    res.status(200).json(courses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getCourse = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return res.status(404).json({ error: 'Invalid course id' });

  try {
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    res.status(200).json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// *** UPDATED createCourse supporting nested modules/videos and multiple uploaded files ***
const createCourse = async (req, res) => {
  try {
    const { name, price, level, lecturer, description } = req.body;

    // Validate required fields
    let emptyFields = [];
    if (!name) emptyFields.push('name');
    if (!price) emptyFields.push('price');
    if (!level) emptyFields.push('level');
    if (!lecturer) emptyFields.push('lecturer');
    if (emptyFields.length > 0) {
      return res.status(400).json({ error: 'Please fill all required fields', emptyFields });
    }

    // Parse requirements safely
    let requirements = [];
    if (req.body.requirements) {
      requirements = typeof req.body.requirements === 'string' 
        ? JSON.parse(req.body.requirements) 
        : req.body.requirements;
    }
    

    // Parse modules safely
    let modules = [];
    if (req.body.modules) {
      modules = typeof req.body.modules === 'string' 
        ? JSON.parse(req.body.modules) 
        : req.body.modules;
    }

    // Attach uploaded video files to the corresponding videos
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        if (file.fieldname === 'image') return; // skip image here

        const match = file.fieldname.match(/^modules\[(\d+)\]\[videos\]\[(\d+)\]\[file\]$/);
        if (match) {
          const moduleIndex = parseInt(match[1], 10);
          const videoIndex = parseInt(match[2], 10);

          if (modules[moduleIndex] && modules[moduleIndex].videos[videoIndex]) {
            modules[moduleIndex].videos[videoIndex].filename = file.filename;
            modules[moduleIndex].videos[videoIndex].size = file.size;
            modules[moduleIndex].videos[videoIndex].type = file.mimetype;
            modules[moduleIndex].videos[videoIndex].createdAt = new Date();
            modules[moduleIndex].videos[videoIndex].updatedAt = new Date();
          }
        }
      });
    }

    // Handle image
    const imageFile = req.files.find(f => f.fieldname === 'image');
    const imagePath = imageFile ? `/uploads/${imageFile.filename}` : null;

    // Create course
    const course = await Course.create({
      name,
      price: parseFloat(price),
      level,
      lecturer,
      description,
      requirements,
      modules,
      image: imagePath,
    });

    console.log('✅ Created course:', course);
    res.status(201).json(course);

  } catch (error) {
    console.error('Create course error:', error);
    res.status(400).json({ error: error.message });
  }
};



const deleteCourse = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return res.status(404).json({ error: 'Invalid course id' });

  try {
    const course = await Course.findByIdAndDelete(id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    // Delete video files from disk
    course.modules.forEach(mod => {
      mod.videos.forEach(video => {
        const filepath = path.join(__dirname, '..', 'uploads', video.filename);
        if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
      });
    });

    res.status(200).json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateCourse = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return res.status(404).json({ error: 'Invalid course id' });

  try {
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    // Parse requirements and modules safely
    let requirements = [];
    if (req.body.requirements) {
      try {
        requirements = typeof req.body.requirements === 'string'
          ? JSON.parse(req.body.requirements)
          : req.body.requirements;
      } catch {
        return res.status(400).json({ error: 'Invalid JSON for requirements' });
      }
    }

    let modules = [];
    if (req.body.modules) {
      try {
        modules = typeof req.body.modules === 'string'
          ? JSON.parse(req.body.modules)
          : req.body.modules;
      } catch {
        return res.status(400).json({ error: 'Invalid JSON for modules' });
      }
    }

    // Attach uploaded files to corresponding videos in modules
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        if (file.fieldname === 'image') return; // skip course image here

        const match = file.fieldname.match(/^modules\[(\d+)\]\[videos\]\[(\d+)\]\[file\]$/);
        if (match) {
          const moduleIndex = parseInt(match[1], 10);
          const videoIndex = parseInt(match[2], 10);
          if (modules[moduleIndex] && modules[moduleIndex].videos && modules[moduleIndex].videos[videoIndex]) {
            modules[moduleIndex].videos[videoIndex].filename = file.filename;
            modules[moduleIndex].videos[videoIndex].size = file.size;
            modules[moduleIndex].videos[videoIndex].type = file.mimetype;
            modules[moduleIndex].videos[videoIndex].createdAt = new Date();
            modules[moduleIndex].videos[videoIndex].updatedAt = new Date();
          }
        }
      });
    }

    // For videos missing filename (existing videos without new upload), preserve filename from existing course data
    modules.forEach((mod, modIndex) => {
      mod.videos.forEach((video, vidIndex) => {
        if (!video.filename) {
          // Try to find existing filename from DB
          const existingVideo = course.modules?.[modIndex]?.videos?.[vidIndex];
          if (existingVideo && existingVideo.filename) {
            video.filename = existingVideo.filename;
            video.size = existingVideo.size;
            video.type = existingVideo.type;
            video.createdAt = existingVideo.createdAt;
            video.updatedAt = new Date();
          } else {
            // no filename at all — handle as error or default
          }
        }
      });
    });

    // Update course fields
    course.name = req.body.name || course.name;
    course.price = req.body.price ? parseFloat(req.body.price) : course.price;
    course.level = req.body.level || course.level;
    course.lecturer = req.body.lecturer || course.lecturer;
    course.description = req.body.description || course.description;
    course.requirements = requirements.length ? requirements : course.requirements;
    course.modules = modules.length ? modules : course.modules;

    // Update course image if new uploaded
    const imageFile = req.files.find(f => f.fieldname === 'image');
    if (imageFile) {
      course.image = `/uploads/${imageFile.filename}`;
    }

    await course.save();
    res.status(200).json(course);

  } catch (error) {
    console.error('Update course error:', error);
    res.status(400).json({ error: error.message });
  }
};


// You can **keep** addModule if you want modules added separately later, otherwise you can remove it:
const addModule = async (req, res) => {
  const { id } = req.params; // course id
  const { name } = req.body;
  if (!isValidId(id)) return res.status(404).json({ error: 'Invalid course id' });
  if (!name) return res.status(400).json({ error: 'Module name required' });

  try {
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    course.modules.push({ name, videos: [] });
    await course.save();
    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Upload video file to module (if you still want to upload videos separately)
const uploadVideoToModule = async (req, res) => {
  const { courseId, moduleId } = req.params;
  if (!isValidId(courseId) || !isValidId(moduleId))
    return res.status(404).json({ error: 'Invalid course or module id' });

  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const mod = course.modules.id(moduleId);
    if (!mod) return res.status(404).json({ error: 'Module not found' });

    const duration = req.body.duration ? Number(req.body.duration) : undefined;

    mod.videos.push({
      name: req.body.name || req.file.originalname,
      duration,
      size: req.file.size,
      type: req.file.mimetype,
      filename: req.file.filename,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await course.save();
    res.status(201).json(mod.videos[mod.videos.length - 1]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const removeVideoFromModule = async (req, res) => {
  const { courseId, moduleId, videoId } = req.params;
  if (!isValidId(courseId) || !isValidId(moduleId) || !isValidId(videoId))
    return res.status(404).json({ error: 'Invalid ID(s)' });

  try {
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const mod = course.modules.id(moduleId);
    if (!mod) return res.status(404).json({ error: 'Module not found' });

    const video = mod.videos.id(videoId);
    if (!video) return res.status(404).json({ error: 'Video not found' });

    // Delete file from disk
    const filepath = path.join(__dirname, '..', 'uploads', video.filename);
    if (fs.existsSync(filepath)) fs.unlinkSync(filepath);

    video.remove();
    await course.save();

    res.status(200).json({ message: 'Video deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getCourses,
  getCourse,
  createCourse,
  deleteCourse,
  updateCourse,
  addModule,
  uploadVideoToModule,
  removeVideoFromModule,
};
