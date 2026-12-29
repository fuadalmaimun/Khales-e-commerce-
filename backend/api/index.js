const app = require("../src/app");
const { connectDB } = require("../src/config/db");
let ready = null;
module.exports = async (req, res) => {
  try {
    if (!ready) ready = connectDB();
    await ready;
  } catch (e) {
    ready = null;
    return res.status(503).json({ message: "Database not connected. Set MONGODB_URI in Vercel env." });
  }
  return app(req, res);
};
