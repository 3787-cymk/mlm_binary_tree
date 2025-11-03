const mongoose = require('mongoose');

const MemberSchema = new mongoose.Schema({
  member_code: { type: String, unique: true, index: true, required: true },
  name: { type: String, required: true },
  email: { type: String, index: true },
  mobile: { type: String },
  password: { type: String },
  sponsor_code: { type: String, default: null }, // parent member_code
  left_member: { type: String, default: null },  // child member_code (left)
  right_member: { type: String, default: null }, // child member_code (right)
  left_count: { type: Number, default: 0 }, // total nodes in left subtree
  right_count: { type: Number, default: 0 }, // total nodes in right subtree
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Member', MemberSchema);
