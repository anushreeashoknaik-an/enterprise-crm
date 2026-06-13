const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const morgan = require("morgan");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// ============ MODELS ============

// User Model
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["admin", "manager", "sales_rep", "viewer"], default: "sales_rep" },
  department: { type: String, default: "sales" },
  avatar: String,
  createdAt: { type: Date, default: Date.now }
});
const User = mongoose.model("User", userSchema);

// Lead Model with Deal Stages
const leadSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true },
  phone: String,
  company: String,
  position: String,
  stage: { 
    type: String, 
    enum: ["new", "contacted", "qualified", "proposal", "negotiation", "closed_won", "closed_lost"],
    default: "new"
  },
  value: { type: Number, default: 0 },
  source: { type: String, enum: ["website", "referral", "cold_call", "email", "social_media"], default: "website" },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  notes: [{ text: String, createdAt: { type: Date, default: Date.now }, createdBy: String }],
  activities: [{ type: mongoose.Schema.Types.ObjectId, ref: "Activity" }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});
const Lead = mongoose.model("Lead", leadSchema);

// Customer Model
const customerSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  email: { type: String, unique: true },
  phone: String,
  company: String,
  industry: String,
  totalSpent: { type: Number, default: 0 },
  lastPurchase: Date,
  status: { type: String, enum: ["active", "inactive", "vip"], default: "active" },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now }
});
const Customer = mongoose.model("Customer", customerSchema);

// Activity/Email Log Model
const activitySchema = new mongoose.Schema({
  type: { type: String, enum: ["email", "call", "meeting", "note"], required: true },
  subject: String,
  description: String,
  leadId: { type: mongoose.Schema.Types.ObjectId, ref: "Lead" },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now }
});
const Activity = mongoose.model("Activity", activitySchema);

// ============ MIDDLEWARE ============
const auth = (req, res, next) => {
  try {
    const token = req.header("Authorization")?.replace("Bearer ", "");
    if (!token) throw new Error();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: "Please authenticate" });
  }
};

const checkRole = (roles) => {
  return async (req, res, next) => {
    const user = await User.findById(req.userId);
    if (!roles.includes(user.role)) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }
    next();
  };
};

// ============ AUTH ROUTES ============
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ success: false, message: "User exists" });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword, role: role || "sales_rep" });
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
    res.json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ success: false, message: "Invalid credentials" });
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return res.status(401).json({ success: false, message: "Invalid credentials" });
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
    res.json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get("/api/auth/me", auth, async (req, res) => {
  const user = await User.findById(req.userId).select("-password");
  res.json({ success: true, user });
});

// ============ LEAD ROUTES ============
app.get("/api/leads", auth, async (req, res) => {
  const leads = await Lead.find().sort({ createdAt: -1 }).populate("assignedTo", "name");
  res.json({ success: true, leads });
});

app.post("/api/leads", auth, async (req, res) => {
  const lead = await Lead.create(req.body);
  res.json({ success: true, lead });
});

app.put("/api/leads/:id", auth, async (req, res) => {
  const lead = await Lead.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ success: true, lead });
});

app.delete("/api/leads/:id", auth, checkRole(["admin", "manager"]), async (req, res) => {
  await Lead.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// ============ CUSTOMER ROUTES ============
app.get("/api/customers", auth, async (req, res) => {
  const customers = await Customer.find().sort({ createdAt: -1 });
  res.json({ success: true, customers });
});

app.post("/api/customers", auth, async (req, res) => {
  const customer = await Customer.create(req.body);
  res.json({ success: true, customer });
});

app.put("/api/customers/:id", auth, async (req, res) => {
  const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ success: true, customer });
});

app.delete("/api/customers/:id", auth, checkRole(["admin", "manager"]), async (req, res) => {
  await Customer.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// ============ ACTIVITY/EMAIL LOG ROUTES ============
app.get("/api/activities", auth, async (req, res) => {
  const activities = await Activity.find().sort({ createdAt: -1 }).populate("createdBy", "name");
  res.json({ success: true, activities });
});

app.post("/api/activities", auth, async (req, res) => {
  const activity = await Activity.create({ ...req.body, createdBy: req.userId });
  res.json({ success: true, activity });
});

// ============ DASHBOARD STATS ============
app.get("/api/dashboard/stats", auth, async (req, res) => {
  const totalLeads = await Lead.countDocuments();
  const totalCustomers = await Customer.countDocuments();
  const pipelineValue = await Lead.aggregate([{ $match: { stage: { $ne: "closed_lost" } } }, { $group: { _id: null, total: { $sum: "$value" } } }]);
  const leadsByStage = await Lead.aggregate([{ $group: { _id: "$stage", count: { $sum: 1 } } }]);
  const recentActivities = await Activity.find().sort({ createdAt: -1 }).limit(5);
  
  res.json({
    success: true,
    stats: {
      totalLeads,
      totalCustomers,
      pipelineValue: pipelineValue[0]?.total || 0,
      leadsByStage,
      recentActivities
    }
  });
});

app.get("/", (req, res) => {
  res.json({ message: "Enterprise CRM API Running!" });
});

// ============ DATABASE CONNECTION ============
mongoose.connect("mongodb://localhost:27017/crm_db")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error(err));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
