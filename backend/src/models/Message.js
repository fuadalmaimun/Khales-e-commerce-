const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, default: "" },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false },
}, { timestamps: true });
module.exports = mongoose.model("Message", schema);
