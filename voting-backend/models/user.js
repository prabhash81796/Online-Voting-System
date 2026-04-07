const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    aadhaarHash: String,
    mobileHash: String,

    // 🔐 encrypted biometric stored as binary
    faceVectorEncrypted: {
      type: Buffer
    },

    isRegistered: Boolean,
    hasVoted: Boolean,
    votedForParty: Number,        // Party ID user voted for
    blockchainTxHash: String,     // Blockchain transaction hash

    // 🕒 RAW timestamps (system / audit)
    lastLoginAt: Date,
    votedAt: Date,

    // 🕒 FORMATTED timestamps (display)
    registeredAtFormatted: String,
    lastLoginAtFormatted: String,
    votedAtFormatted: String
  },
  {
    timestamps: true // ✅ auto creates createdAt & updatedAt
  }
);

module.exports = mongoose.model("User", UserSchema);
