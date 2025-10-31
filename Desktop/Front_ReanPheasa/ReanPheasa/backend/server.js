require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const courseRoutes = require('./routes/courseRoute');
const userRoutes = require('./routes/userRoute');


const app = express();
const cors = require('cors');
app.use(cors());
// 1. Define upload path early
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);


// 3. Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 2. Multer config (optional, if used here)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname),
});
const upload = multer({ storage });
// Optional: allow React frontend to access API
// const cors = require('cors');
// app.use(cors());

// 4. Logger
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// 5. API routes
app.use('/api/courses', courseRoutes);
app.use('/api/users', userRoutes);


// 6. Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: err.message });
});

// 7. Start DB + server
const PORT = process.env.PORT || 4000;
mongoose
  .connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  })
  .catch(err => console.error('❌ DB connection error:', err));
