const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  dateOfBirth: { type: Date },
  sex: { type: String, enum: ['Male', 'Female', 'Other'] },
  phoneNumber: { type: String },
  city: { type: String },
  country: { type: String },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String },
  image: { type: String }, // ✅ New field
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
