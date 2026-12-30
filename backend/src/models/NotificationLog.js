const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  type: { type: String, required: true, index: true },
  title: String, body: String, url: String,
  audience: { type: String, default: "all" },
  sent: { type: Number, default: 0 },
  dedupeKey: { type: String, default: "", index: true },
}, { timestamps: true });
module.exports = mongoose.model("NotificationLog", schema);
