const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
    },

    password: {
      type: String,
      required: function () {
        return this.authProvider !== "google";
      },
    },

    bio: String,
    profile: String,

    farmName: String,
    location: String,
    aboutFarm: String,

    role: {
      type: String,
      enum: [ "farmer", "investor", "admin"],
      default: "buyer",
    },

    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
    },

    status: {
      type: String,
      enum: ["pending", "verified", "reported"],
      default: "pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
