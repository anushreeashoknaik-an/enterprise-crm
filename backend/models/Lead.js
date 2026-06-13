const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, required: true },
  company: { type: String, required: true },
  position: String,
  source: { type: String, enum: ["website", "referral", "social_media", "email_campaign", "cold_call", "conference"], default: "website" },
  status: { type: String, enum: ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"], default: "new" },
  score: { type: Number, min: 0, max: 100, default: 0 },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  estimatedValue: { type: Number, default: 0 },
  followUpDate: Date,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Lead", leadSchema);
