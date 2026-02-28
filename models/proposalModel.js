const mongoose = require("mongoose");

/* ================= INVESTMENT SCHEMA ================= */
const InvestmentSchema = new mongoose.Schema(
  {
    investorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    investorName: String,
    investorimg: String,
    amount: { type: Number, required: true },
    expectedReturn: Number,
    paymentId:String,
  },
  { timestamps: true }
);

/* ================= COMMENT SCHEMA ================= */
const CommentSchema = new mongoose.Schema(
  {
    investorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    investorName: String,
    investerimg:String,
    content: String,
  },
  { timestamps: true }
);

/* ================= MEDIA SCHEMA ================= */
const MediaSchema = new mongoose.Schema({
  type: { type: String, enum: ["image", "video"] },
  url: String,
});

/* ================= UPDATE SCHEMA ================= */
const UpdateSchema = new mongoose.Schema(
  {
    content: { type: String, required: true },
    media: [MediaSchema],
    comments: [CommentSchema],
  },
  { timestamps: true }
);

/* ================= PROPOSAL SCHEMA ================= */
const ProposalSchema = new mongoose.Schema(
  {
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    farmerName: { type: String, required: true },
    farmerAvatar: {
      type: String,
      required: true,
      default: "https://i.ibb.co/default-avatar.png", // default avatar
    },
    farmerStatus:String,
    title: { type: String, required: true },
    description: { type: String, required: true },
    location: { type: String, required: true },
    category: { type: String, required: true },
    bgimage: { type: String, required: true },
    image: { type: String, required: true },

    targetAmount: { type: Number, required: true },
    raisedAmount: { type: Number, default: 0 },

    duration: { type: Number, required: true }, // months
    expectedReturn: { type: Number, required: true }, // percentage
    risk:{
      type:String,
      required: true
    }, 
    status: {
      type: String,
      enum: ["active", "funded", "completed"],
      default: "active",
    },

    lastDate:{
      type: Date,
     required: true,
    }, // optional closing date

    investments: [InvestmentSchema],
    updates: [UpdateSchema],
  },
  { timestamps: true }
);

// Pre-save hook to auto-update status
ProposalSchema.pre("save", function () {
  // this points to the document
  if (this.raisedAmount >= this.targetAmount) {
    this.status = "funded";
  }
});

module.exports = mongoose.model("Proposal", ProposalSchema);
