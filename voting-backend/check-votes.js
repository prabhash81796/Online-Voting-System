const mongoose = require("mongoose");
const User = require("./models/User");

// Connect to MongoDB
mongoose
    .connect("mongodb://127.0.0.1:27017/votingDB")
    .then(() => {
        console.log("✅ Connected to MongoDB");
        checkVotes();
    })
    .catch((err) => console.error("❌ MongoDB Connection Error:", err));

const PARTY_NAMES = {
    1: "BJP",
    2: "Congress",
    3: "AAP",
    4: "TDP",
    5: "YSRCP",
    6: "NOTA"
};

async function checkVotes() {
    try {
        console.log("\n📊 Fetching Vote Counts from MongoDB...");

        // 1. Aggregation Query
        const results = await User.aggregate([
            { $match: { hasVoted: true } },
            { $group: { _id: "$votedForParty", count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);

        // Format for display
        const tableData = results.map(r => ({
            "Party ID": r._id,
            "Party Name": PARTY_NAMES[r._id] || "Unknown",
            "Vote Count": r.count
        }));

        if (tableData.length === 0) {
            console.log("⚠️ No votes recorded yet.");
        } else {
            console.table(tableData);
        }

        // 2. Recent Transactions
        console.log("\nRecent Transactions (Last 10):");
        const recent = await User.find({ hasVoted: true })
            .sort({ votedAt: -1 })
            .limit(10)
            .select("aadhaarHash votedForParty votedAtFormatted blockchainTxHash");

        if (recent.length === 0) {
            console.log("No transactions found.");
        } else {
            recent.forEach((tx, i) => {
                console.log(`${i + 1}. [${tx.votedAtFormatted}] Party: ${PARTY_NAMES[tx.votedForParty]} | Tx: ${tx.blockchainTxHash ? tx.blockchainTxHash.substring(0, 15) + "..." : "Pending"}`);
            });
        }

        console.log("\n✅ Done.");
        process.exit(0);
    } catch (err) {
        console.error("Error fetching votes:", err);
        process.exit(1);
    }
}
