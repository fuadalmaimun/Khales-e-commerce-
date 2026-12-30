const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
    // Blocked by an admin: cannot sign in or order (see middleware/auth.js,
    // auth.js session hook, routes/orderRoutes.js). Mirrored to the
    // Better Auth user doc by authSync.js.
    isBlocked: { type: Boolean, default: false },
    address: {
      district: { type: String, default: "" },
      thana: { type: String, default: "" },
      address: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

// Hash the password before saving (only when it changed).
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
