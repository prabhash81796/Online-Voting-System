const express = require("express");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");
const cors = require("cors");
const crypto = require("crypto");
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");
const User = require("./models/User");
const Complaint = require("./models/Complaint");
const blockchainService = require("./services/blockchainService");

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// 🛠️ Global BigInt serialization patch (Web3 v4 returns many BigInts)
BigInt.prototype.toJSON = function () { return this.toString() };

// 🔐 Multer (receive images in memory)
const upload = multer({ storage: multer.memoryStorage() });

// 🔐 Hash helper
function hashValue(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

// 🕒 Date formatter → YY-MM-DD 12:18 PM
function formatDateTime(date) {
  const d = new Date(date);

  const year = d.getFullYear().toString().slice(-2);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";

  hours = hours % 12 || 12;

  return `${year}-${month}-${day} ${hours}:${minutes} ${ampm}`;
}

// 🔗 MongoDB connection
mongoose
  .connect("mongodb://127.0.0.1:27017/votingDB")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error("MongoDB error:", err));

// 🔗 Initialize blockchain service
blockchainService.initialize().catch(err => {
  console.warn("⚠️  Blockchain service not initialized:", err.message);
  console.warn("⚠️  Deploy contract first: truffle migrate --network mumbai");
});

/* =========================================================
   ✅ FACE EXTRACTION PROXY (App → Node → Python ML)
   This is the MISSING route that the app calls first.
   It forwards images to the Python ML service and returns
   the encrypted face vector to the React Native app.
========================================================= */
app.post("/extract-face-proxy", upload.array("images"), async (req, res) => {
  try {
    const files = req.files;

    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No images received"
      });
    }

    console.log(`📸 Received ${files.length} image(s) for face extraction`);

    // Forward images to Python ML service
    const formData = new FormData();
    files.forEach((file, index) => {
      formData.append("images", file.buffer, {
        filename: `face${index}.jpg`,
        contentType: file.mimetype || "image/jpeg"
      });
    });

    const ML_URL = process.env.ML_URL || "http://127.0.0.1:5000";
    console.log(`🔗 Forwarding to ML service at ${ML_URL}/extract-face`);

    const mlResponse = await axios.post(`${ML_URL}/extract-face`, formData, {
      headers: formData.getHeaders(),
      timeout: 120000 // 2 minutes (ML model takes time on CPU)
    });

    console.log(`✅ ML extraction result: success=${mlResponse.data.success}`);
    return res.json(mlResponse.data);

  } catch (err) {
    console.error("❌ extract-face-proxy error:", err.message);

    // If ML service is down, give a clear message
    if (err.code === "ECONNREFUSED") {
      return res.status(503).json({
        success: false,
        message: "Face recognition service is not running. Please start the Python ML service on port 5000."
      });
    }

    return res.status(500).json({
      success: false,
      message: err.message || "Face extraction failed"
    });
  }
});

/* =========================================================
   ✅ REGISTRATION API
========================================================= */
app.post("/save-face-vector", upload.array("images"), async (req, res) => {
  try {
    const { aadhaar, mobile, encryptedVectorBase64 } = req.body;

    if (!aadhaar || !mobile || !encryptedVectorBase64) {
      return res.status(400).json({ success: false, message: "Missing data" });
    }

    const aadhaarHash = hashValue(aadhaar);
    const mobileHash = hashValue(mobile);
    const encryptedBuffer = Buffer.from(encryptedVectorBase64, "base64");

    // 1. Check if Aadhaar or Mobile already exists in DB
    const existingAadhaar = await User.findOne({ aadhaarHash });
    const existingMobile = await User.findOne({ mobileHash });
    const existingUser = existingAadhaar || existingMobile;

    // 2. Check if Face already exists in DB (FACE DEDUPLICATION)
    let isFaceDuplicate = false;
    try {
      const allUsers = await User.find(
        { isRegistered: true, faceVectorEncrypted: { $exists: true } },
        { faceVectorEncrypted: 1 }
      );

      if (allUsers.length > 0 && req.files && req.files.length > 0) {
        const allVectorsBase64 = allUsers.map(u => u.faceVectorEncrypted.toString("base64"));
        const FormDataLib = require("form-data");
        const formData = new FormDataLib();

        req.files.forEach((file, index) => {
          formData.append("images", file.buffer, {
            filename: `face${index}.jpg`,
            contentType: "image/jpeg"
          });
        });

        formData.append("all_vectors", JSON.stringify(allVectorsBase64));

        const dupResponse = await axios.post(
          "http://127.0.0.1:5000/check-duplicate-face",
          formData,
          { headers: formData.getHeaders() }
        );

        if (dupResponse.data.success && dupResponse.data.duplicate) {
          isFaceDuplicate = true;
          console.warn("🚫 Duplicate face detected! Similarity:", dupResponse.data.similarity);
        }
      }
    } catch (dupErr) {
      console.error("⚠️ Face dedup check failed (non-blocking):", dupErr.message);
    }

    // =========================================================
    // 3. APPLY USER'S EXACT ERROR MATRIX
    // =========================================================

    // SCENARIO A: Face is a Duplicate (matches an existing face in DB)
    if (isFaceDuplicate) {
      if (existingUser) {
        // Did they enter both exactly the same?
        if (existingAadhaar && existingMobile) {
          return res.status(409).json({ success: false, message: "user alredy registered" });
        } else {
          // They entered the same Face, but only one of Aadhaar/Mobile matches (Condition 2)
          return res.status(409).json({ success: false, message: "this face is registred with another credentials" });
        }
      } else {
        // They entered totally different Aadhaar/Mobile, but same Face (Condition 1)
        return res.status(409).json({ success: false, message: "this face is registred with another credentials" });
      }
    }

    // SCENARIO B: Face is Brand New (No Duplicate Face)
    if (!isFaceDuplicate) {
      if (existingUser) {
        // They entered an already registered Aadhaar/Mobile, but scanned a DIFFERENT face (Condition 3)
        return res.status(409).json({ success: false, message: "the adhadr and mobile number are used for diffrent face" });
      }
    }

    // =========================================================
    // 4. All checks passed — Save new user
    // =========================================================
    const now = new Date();

    const user = new User({
      aadhaarHash,
      mobileHash,
      faceVectorEncrypted: encryptedBuffer,
      isRegistered: true,
      hasVoted: false,
      registeredAtFormatted: formatDateTime(now)
    });

    await user.save();

    res.json({
      success: true,
      message: "User registered successfully"
    });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

/* =========================================================
   🔐 LOGIN FACE VERIFICATION API
========================================================= */
app.post(
  "/verify-login-face",
  (req, res, next) => {
    upload.array("images")(req, res, (err) => {
      if (err) {
        console.error("❌ Multer upload error:", err.message);
        return res.status(400).json({ success: false, message: "Image upload failed: " + err.message });
      }
      next();
    });
  },
  async (req, res) => {
    console.log("📥 Received /verify-login-face request");
    try {
      const { aadhaar, mobile } = req.body;

      if (!aadhaar || !mobile || !req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Missing data"
        });
      }

      // 🔐 Hash Aadhaar & Mobile
      const aadhaarHash = hashValue(aadhaar);
      const mobileHash = hashValue(mobile);

      // 🔍 Find registered user
      console.log(`🔍 Checking user: Aadhaar Hash: ${aadhaarHash.substring(0, 10)}... Mobile Hash: ${mobileHash.substring(0, 10)}...`);
      const user = await User.findOne({ aadhaarHash, mobileHash });
      if (!user) {
        console.log("❌ User not registered");
        return res.json({
          success: false,
          message: "User not registered"
        });
      }

      // 🔗 Prepare request for Python ML
      const formData = new FormData();

      req.files.forEach((file, index) => {
        formData.append("images", file.buffer, {
          filename: `face${index}.jpg`,
          contentType: "image/jpeg"
        });
      });

      formData.append(
        "stored_vector",
        user.faceVectorEncrypted.toString("base64")
      );

      // 🔗 Call Python ML
      const ML_URL = process.env.ML_URL || "http://127.0.0.1:5000";
      console.log(`🔗 Calling Python ML service at ${ML_URL}/verify-face...`);
      const mlResponse = await axios.post(
        `${ML_URL}/verify-face`,
        formData,
        { 
          headers: formData.getHeaders(),
          timeout: 120000 // 2 minutes timeout to prevent client Network Error
        }
      );
      console.log("✅ ML service response received. Success:", mlResponse.data.success);

      if (!mlResponse.data.success) {
        console.warn("❌ ML Verification Failed:", mlResponse.data.message);
        return res.json({
          success: false,
          message: mlResponse.data.message || "Face verification failed"
        });
      }

      if (!mlResponse.data.match) {
        return res.json({
          success: false,
          message: "Face does not match"
        });
      }

      // ✅ ALL CHECKS PASSED — UPDATE LOGIN TIMESTAMP
      const now = new Date();
      user.lastLoginAt = now;
      user.lastLoginAtFormatted = formatDateTime(now);
      await user.save();

      return res.json({
        success: true,
        match: true,
        similarity: mlResponse.data.similarity,
        alreadyVoted: user.hasVoted
      });

    } catch (err) {
      console.error("Login verification error:", err.message);
      if (err.response && err.response.data) {
        console.error("ML service error response:", err.response.data);
      }
      res.status(500).json({
        success: false,
        message: "Server error: " + (err.message || "Unknown error")
      });
    }
  }
);

/* =========================================================
   🔄 PROXY: EXTRACT FACE (Phone -> Node -> Python)
   Solves firewall issues by avoiding direct Phone -> Python (5000) connection
   ========================================================= */
app.post(
  "/extract-face-proxy",
  upload.array("images"),
  async (req, res) => {
    console.log("📥 Received /extract-face-proxy request");
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: "No images provided"
        });
      }

      // 🔗 Prepare request for Python ML
      const formData = new FormData();
      req.files.forEach((file, index) => {
        formData.append("images", file.buffer, {
          filename: `face${index}.jpg`,
          contentType: "image/jpeg"
        });
      });

      console.log("🔗 Forwarding to Python ML service...");
      const mlResponse = await axios.post(
        "http://127.0.0.1:5000/extract-face",
        formData,
        { headers: formData.getHeaders() }
      );

      console.log("✅ ML Extraction Success:", mlResponse.data.success);
      res.json(mlResponse.data);

    } catch (err) {
      console.error("Proxy error:", err.message);
      if (err.response) console.error("ML Response:", err.response.data);
      res.status(500).json({
        success: false,
        message: "ML Service unavailable"
      });
    }
  }
);


/* =========================================================
   🗳️ VOTING API ENDPOINTS
   ========================================================= */

// Get all parties
app.get("/parties", async (req, res) => {
  try {
    const parties = await blockchainService.getAllParties();
    res.json({ success: true, parties });
  } catch (err) {
    console.error("Get parties error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Cast vote on blockchain
app.post("/cast-vote", async (req, res) => {
  try {
    const { aadhaar, mobile, partyId } = req.body;

    if (!aadhaar || !mobile || !partyId) {
      return res.status(400).json({
        success: false,
        message: "Missing data"
      });
    }

    // Validate party ID (1-6)
    if (partyId < 1 || partyId > 6) {
      return res.status(400).json({
        success: false,
        message: "Invalid party ID"
      });
    }

    // Hash credentials
    const aadhaarHash = hashValue(aadhaar);
    const mobileHash = hashValue(mobile);

    // Check if user exists and is registered
    const user = await User.findOne({ aadhaarHash, mobileHash });
    if (!user) {
      return res.json({
        success: false,
        message: "User not registered"
      });
    }

    // Check if already voted in MongoDB
    if (user.hasVoted) {
      return res.json({
        success: false,
        message: "User has already voted"
      });
    }

    // Double-check on blockchain
    const aadhaarHashHex = "0x" + aadhaarHash;
    const votedOnChain = await blockchainService.hasUserVoted(aadhaarHashHex);
    if (votedOnChain) {
      return res.json({
        success: false,
        message: "User has already voted on blockchain"
      });
    }

    // Cast vote on blockchain
    const txResult = await blockchainService.castVote(aadhaarHashHex, partyId);

    // Update MongoDB
    const now = new Date();
    user.hasVoted = true;
    user.votedForParty = partyId;
    user.votedAt = now;
    user.votedAtFormatted = formatDateTime(now);
    user.blockchainTxHash = txResult.transactionHash;
    await user.save();

    res.json({
      success: true,
      message: "Vote cast successfully",
      transactionHash: txResult.transactionHash,
      explorerUrl: txResult.explorerUrl,
      blockNumber: txResult.blockNumber
    });

  } catch (err) {
    console.error("Cast vote error:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Server error"
    });
  }
});

// Check if user has voted
app.post("/has-voted", async (req, res) => {
  try {
    const { aadhaar, mobile } = req.body;

    if (!aadhaar || !mobile) {
      return res.status(400).json({
        success: false,
        message: "Missing data"
      });
    }

    const aadhaarHash = hashValue(aadhaar);
    const mobileHash = hashValue(mobile);

    const user = await User.findOne({ aadhaarHash, mobileHash });
    if (!user) {
      return res.json({
        success: false,
        message: "User not found"
      });
    }

    res.json({
      success: true,
      hasVoted: user.hasVoted || false,
      votedForParty: user.votedForParty || null,
      votedAt: user.votedAtFormatted || null
    });

  } catch (err) {
    console.error("Has voted error:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// Get voting results from MongoDB (Synced with Blockchain)
app.get("/voting-results", async (req, res) => {
  try {
    // 1. Get all parties from blockchain (to ensure we have the correct names/IDs)
    //    We could also hardcode or fetch from a config, but this keeps it dynamic.
    const parties = await blockchainService.getAllParties();

    // 2. Aggregate votes from MongoDB User collection
    //    Group by `votedForParty` and count
    const aggregation = await User.aggregate([
      { $match: { hasVoted: true } },
      { $group: { _id: "$votedForParty", count: { $sum: 1 } } }
    ]);

    // 3. Map MongoDB counts to Party objects
    const results = parties.map(party => {
      const partyId = Number(party.id);
      const match = aggregation.find(a => a._id === partyId);
      return {
        ...party,
        voteCount: match ? match.count : 0, // Override blockchain count with MongoDB count
        votes: [] // We don't need detailed votes for the chart summary here
      };
    });

    // 4. Fetch the latest votes per party to build the ledger accurately

    // Attach recent votes to the response for the "Recent Blockchain Transactions" section
    // We can attach them to a specific "ledger" property or distribute them. 
    // The frontend expects `results` to be an array of parties.
    // Let's tack the ledger onto a separate property if we can, or strict adherence to previous format?
    // The previous format had `votes` array inside each party. 
    // To minimize frontend changes, let's just return the `results` as Parties with `voteCount`.
    // BUT the frontend `dashboard.tsx` logic for the Ledger expects `votes` inside parties or a separate list.
    // Let's look at `dashboard.tsx` again. 
    // It iterates `results`, and for each party, maps `party.votes`.
    // If we want the ledger to work, we should populate `party.votes` with the recent votes for THAT party.

    // Better approach for the Ledger in Dashboard:
    // The frontend code:
    // data.results.forEach((party) => { if (party.votes) ... allVotes.push(...) })
    // So we need to populate `votes` inside each party object.

    // Let's fetch ALL votes with a limit (or just the top 5 globally and distribute them? No, that's complex).
    // Actually, simply populating `votes` for each party with the *recent* votes for that party is best.

    for (const party of results) {
      const partyId = Number(party.id);
      const partyVotes = await User.find({ hasVoted: true, votedForParty: partyId })
        .sort({ votedAt: -1 })
        .limit(5) // Limit to 5 per party to keep payload light
        .select("aadhaarHash votedForParty votedAtFormatted blockchainTxHash");

      party.votes = partyVotes.map(v => ({
        userId: v.aadhaarHash,
        timestamp: v.votedAtFormatted || new Date().toISOString(),
        partyId: partyId
      }));
    }

    res.json({
      success: true,
      results
    });
  } catch (err) {
    console.error("Get results error:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// 📝 Submit Complaint
app.post("/complaints", async (req, res) => {
  try {
    const { aadhaar, category, description } = req.body;

    if (!aadhaar || !category || !description) {
      return res.status(400).json({
        success: false,
        message: "Missing complaint data"
      });
    }

    const voterAadhaarHash = hashValue(aadhaar);

    const newComplaint = new Complaint({
      voterAadhaarHash,
      category,
      description
    });

    await newComplaint.save();

    res.json({
      success: true,
      message: "Complaint submitted successfully. Our team will review it."
    });

  } catch (err) {
    console.error("Complaint submission error:", err);
    res.status(500).json({
      success: false,
      message: "Server error while submitting complaint"
    });
  }
});

const os = require("os");
const PORT = 3000;

function getNetworkIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "localhost";
}

app.listen(PORT, "0.0.0.0", () => {
  const lanIp = getNetworkIp();
  console.log(`✅ Node backend running at http://0.0.0.0:${PORT}`);
  console.log(`👉 Accessible on LAN at http://${lanIp}:${PORT}`);
});
