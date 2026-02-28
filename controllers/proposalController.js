const User = require('../models/userModel');
const Proposal = require('../models/proposalModel');
const jwt = require('jsonwebtoken');
const mongoose = require("mongoose");
const Stripe = require("stripe");
const stripe = new Stripe(process.env.paymentKey);
const cloudinary = require("../config/cloudinary");
//  CREATE PROPOSAL 
exports.createProposal = async (req, res) => {
  console.log("CREATE PROPOSAL NEW VERSION RUNNING");
  try {
    console.log(req.body);
    console.log(req.files);

    const {
      title,
      description,
      location,
      targetAmount,
      duration,
      expectedReturn,
      category,
      lastDate,
      risk,
    } = req.body;

    // validation
    if (
      !title ||
      !description ||
      !location ||
      !targetAmount ||
      !duration ||
      !expectedReturn ||
      !category ||
      !risk ||
      !lastDate
    ) {
      return res.status(400).json({
        message: "All fields including last date are required",
      });
    }

    const parsedLastDate = new Date(lastDate);

    if (isNaN(parsedLastDate.getTime())) {
      return res.status(400).json({ message: "Invalid last date format" });
    }

    if (parsedLastDate < new Date()) {
      return res.status(400).json({
        message: "Last date must be in the future",
      });
    }


if (!req.files?.bgimage || !req.files?.image) {

  return res.status(400).json({ message: "Images required" });
}



const bgimage = req.files.bgimage[0].path;
const image = req.files.image[0].path;

console.log("FINAL BG URL:", bgimage);
console.log("FINAL IMAGE URL:", image);
    

 
    const email = req.payload;
    const farmer = await User.findOne({ email });

    if (!farmer) {
      return res.status(404).json({ message: "Farmer not found" });
    }

  
    const proposal = new Proposal({
      farmerId: farmer._id,
      farmerName: farmer.username,
      farmerAvatar:
        farmer.profile || "https://i.ibb.co/default-avatar.png",

      title,
      description,
      location,
      category,
      risk,

      bgimage,   
      image,     

      targetAmount: Number(targetAmount),
      raisedAmount: 0,
      duration: Number(duration),
      expectedReturn: Number(expectedReturn),

      status: "active",
      lastDate: parsedLastDate,

      investments: [],
      updates: [],
    });

    const savedProposal = await proposal.save();


    return res.status(201).json({
      message: "Proposal created successfully",
      proposal: savedProposal,
    });
  } catch (error) {
    console.error("Create proposal error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

//  GET ACTIVE PROPOSALS 
exports.getActiveProposals = async (req, res) => {
  try {
    const proposals = await Proposal.find({
      status: "active",
      lastDate: { $gte: new Date() },
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      proposals,
    });
  } catch (error) {
    console.error("Get active proposals error:", error);
    res.status(500).json({ message: "Server error" });
  }
};
//GET PROPOSALS BY FARMER
exports.getProposalsByFarmer = async (req, res) => {
  try {
    const email = req.payload;
    const farmer = await User.findOne({ email });

    if (!farmer) {
      return res.status(404).json({ message: "Farmer not found" });
    }

    const proposals = await Proposal.find({ farmerId: farmer._id })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      proposals,
    });
  } catch (error) {
    console.error("Get proposals by farmer error:", error);
    res.status(500).json({ message: "Server error" });
  }
};


// GET LAST 4 PROPOSALS
exports.getLatestProposals = async (req, res) => {
  try {
    const proposals = await Proposal.find()
      .sort({ createdAt: -1 }) // latest first
      .limit(3)
      .populate("farmerId", "username profile");

    res.status(200).json({
      success: true,
      proposals,
    });
  } catch (error) {
    console.error("Get latest proposals error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

//  UPDATE LAST DATE 
exports.updateProposalLastDate = async (req, res) => {
  try {
    const { proposalId, lastDate } = req.body;

    if (!proposalId || !lastDate) {
      return res.status(400).json({
        message: "proposalId and lastDate are required",
      });
    }

    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const parsedDate = new Date(lastDate);
    parsedDate.setHours(0, 0, 0, 0);

    if (isNaN(parsedDate.getTime()) || parsedDate < today) {
      return res.status(400).json({ message: "Invalid last date" });
    }

    const proposal = await Proposal.findByIdAndUpdate(
      proposalId,
      { lastDate: parsedDate },
      { new: true }
    );

    if (!proposal) {
      return res.status(404).json({ message: "Proposal not found" });
    }

    res.status(200).json({
      message: "Last date updated successfully",
      proposal,
    });
  } catch (error) {
    console.error("Update last date error:", error);
    res.status(500).json({ message: "Server error" });
  }
};
// proposalbyid
exports.getProposalById = async (req, res) => {
  console.log(req.params);

  try {
    const { id } = req.params;

    // Validate Mongo ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid proposal ID",
      });
    }

    const proposal = await Proposal.findById(id);

   
    if (!proposal) {
      return res.status(404).json({
        message: "Proposal not found",
      });
    }

    res.status(200).json({
      success: true,
      proposal,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Error fetching proposal",
      error: err.message,
    });
  }
};




//  CREATE STRIPE CHECKOUT 
exports.createInvestmentCheckout = async (req, res) => {
  try {
    const { proposalId } = req.params;
    const { amount } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "Invalid investment amount" });
    }

  
    const email = req.payload;

    const investor = await User.findOne({ email });
    if (!investor) {
      return res.status(404).json({ message: "Investor not found" });
    }

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) {
      return res.status(404).json({ message: "Proposal not found" });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",

      success_url: `http://localhost:5173/payment-success?session_id={CHECKOUT_SESSION_ID}&proposalId=${proposalId}`,
      cancel_url: "http://localhost:5173/payment-error",
      // cancel_url: `${process.env.FRONTEND_URL}/payment-error`,
     
      metadata: {
        proposalId: proposal._id.toString(),
        investorEmail: email,
      },

      line_items: [
        {
          price_data: {
            currency: "inr",
            product_data: {
              name: `Farmer : ${proposal.farmerName}`,
              description: `Investment in ${proposal.title}`,
            },
            unit_amount: Math.round(Number(amount) * 100),
          },
          quantity: 1,
        },
      ],
    });

    res.status(200).json({
      message: "Stripe session created",
      sessionId: session.id,
      url: session.url,
    });
  } catch (error) {
    console.error("STRIPE CHECKOUT ERROR:", error);
    res.status(500).json({
      message: "Stripe checkout failed",
      error: error.message,
    });
  }
};


// VERIFY PAYMENT & SAVE INVESTMENT 
// exports.verifyInvestmentPayment = async (req, res) => {
//   try {
//     const { sessionId } = req.body;

//     if (!sessionId) {
//       return res.status(400).json({ message: "Session ID is required" });
//     }

//     const session = await stripe.checkout.sessions.retrieve(sessionId);

//     if (session.payment_status !== "paid") {
//       return res.status(400).json({ message: "Payment not verified" });
//     }

//     const { proposalId, investorEmail } = session.metadata;
//     const amount = session.amount_total / 100;

//     const investor = await User.findOne({ email: investorEmail });
//     if (!investor) {
//       return res.status(404).json({ message: "Investor not found" });
//     }

//     const proposal = await Proposal.findById(proposalId);
//     if (!proposal) {
//       return res.status(404).json({ message: "Proposal not found" });
//     }

//     //  Prevent duplicate investment
//     const alreadyExists = proposal.investments.some(
//       (inv) => inv.paymentSessionId === session.id
//     );

//     if (alreadyExists) {
//       return res.status(400).json({
//         message: "Investment already recorded",
//       });
//     }

//     //  Save investment
//     proposal.investments.push({
//       investorId: investor._id,
//       investorName: investor.username,
//       investorimg: investor.profile,
//       amount,
//       expectedReturn: proposal.expectedReturn,
//       paymentSessionId: session.id,
//       paidAt: new Date(),
//     });

//     proposal.raisedAmount += amount;

//     if (proposal.raisedAmount >= proposal.targetAmount) {
//       proposal.status = "funded";
//     }

//     await proposal.save();

//     res.status(200).json({
//       message: "Investment successful",
//       proposal,
//     });
//   } catch (error) {
//     console.error("VERIFY PAYMENT ERROR:", error);
//     res.status(500).json({ message: "Server error" });
//   }
// };
// VERIFY PAYMENT & SAVE/UPDATE INVESTMENT
exports.verifyInvestmentPayment = async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({ message: "Session ID is required" });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid") {
      return res.status(400).json({ message: "Payment not verified" });
    }

    const { proposalId, investorEmail } = session.metadata;
    const amount = session.amount_total / 100;

    const investor = await User.findOne({ email: investorEmail });
    if (!investor) {
      return res.status(404).json({ message: "Investor not found" });
    }

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) {
      return res.status(404).json({ message: "Proposal not found" });
    }

    // Check if investor already exists
    const existingInvestment = proposal.investments.find(
      (inv) => inv.investorId.toString() === investor._id.toString()
    );

    if (existingInvestment) {
      // Update the amount and paidAt
      existingInvestment.amount += amount;
      existingInvestment.paidAt = new Date();
      existingInvestment.paymentSessionId = session.id;
    } else {
      // Create new investment
      proposal.investments.push({
        investorId: investor._id,
        investorName: investor.username,
        investorimg: investor.profile,
        amount,
        expectedReturn: proposal.expectedReturn,
        paymentSessionId: session.id,
        paidAt: new Date(),
      });
    }

    // Update raised amount
    proposal.raisedAmount += amount;

    if (proposal.raisedAmount >= proposal.targetAmount) {
      proposal.status = "funded";
    }

    await proposal.save();

    res.status(200).json({
      message: "Investment successful",
      proposal,
    });
  } catch (error) {
    console.error("VERIFY PAYMENT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};


exports.getMyInvestments = async (req, res) => {
  try {
    const email = req.payload;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 4;
    const skip = (page - 1) * limit;

    const investor = await User.findOne({ email });
    if (!investor) {
      return res.status(404).json({ message: "Investor not found" });
    }

    const proposals = await Proposal.find({
      "investments.investorId": investor._id,
    }).select(
      "title status image bgimage updates farmerName farmerAvatar investments"
    );

    let allInvestments = [];

    proposals.forEach((proposal) => {
      proposal.investments.forEach((inv) => {
        if (inv.investorId.toString() === investor._id.toString()) {
          allInvestments.push({
            paymentId: inv.paymentId,
            proposalId: proposal._id,
            proposalTitle: proposal.title,
            amount: inv.amount,
            expectedReturn: inv.expectedReturn,
            investedAt: inv.createdAt,
            proposalStatus: proposal.status,
            proposalImage: proposal.image || proposal.bgimage || null,

      
            updates: proposal.updates,
            farmerName: proposal.farmerName,
            farmerAvatar: proposal.farmerAvatar,
          });
        }
      });
    });

    allInvestments.sort(
      (a, b) => new Date(b.investedAt) - new Date(a.investedAt)
    );

    const total = allInvestments.length;

    res.status(200).json({
      success: true,
      investments: allInvestments.slice(skip, skip + limit),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get investments error:", error);
    res.status(500).json({ message: "Server error" });
  }
};



//get all proposals
exports.getAllProposals = async (req, res) => {
  try {
    const proposals = await Proposal.find()
      .populate("farmerId", "username farmName location")
      .populate("investments.investorId", "username email");

    res.status(200).json(proposals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteUserbyId = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id)
      return res.status(400).json({ message: "User ID required" });

    const user = await User.findById(id);
    if (!user)
      return res.status(404).json({ message: "User not found" });

    const userObjectId = new mongoose.Types.ObjectId(id);

    // BLOCK ACTIVE FARMERS
    if (user.role === "farmer") {
      const proposalCount = await Proposal.countDocuments({
        farmerId: userObjectId
      });

      if (proposalCount > 0) {
        return res.status(400).json({
          message: "Farmer has proposals. Cannot delete."
        });
      }
    }

    // BLOCK ACTIVE INVESTORS
    if (user.role === "investor") {
      const investmentCount = await Proposal.countDocuments({
        "investments.investorId": userObjectId
      });

      if (investmentCount > 0) {
        return res.status(400).json({
          message: "Investor has investments. Cannot delete."
        });
      }
    }

   
    await Proposal.updateMany(
      {},
      { $pull: { investments: { investorId: userObjectId } } }
    );

    await Proposal.deleteMany({ farmerId: userObjectId });

    await User.findByIdAndDelete(id);

    res.status(200).json({
      message: "User deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to delete user",
      error: error.message
    });
  }
};

// ADD UPDATE TO PROPOSAL
exports.addUpdateToProposal = async (req, res) => {
  try {
    const { proposalId } = req.params;
    const { content } = req.body;

    console.log("ADD UPDATE RUNNING");
    console.log("Body:", req.body);
    console.log("Files:", req.files);

    // Validation
    if (!content || content.trim() === "") {
      return res.status(400).json({ message: "Content is required" });
    }

    // Find farmer
    const email = req.payload;
    const farmer = await User.findOne({ email });

    if (!farmer) {
      return res.status(404).json({ message: "Farmer not found" });
    }

    // Find proposal
    const proposal = await Proposal.findById(proposalId);

    if (!proposal) {
      return res.status(404).json({ message: "Proposal not found" });
    }

    // Ownership check
    if (!proposal.farmerId.equals(farmer._id)) {
      return res.status(403).json({
        message: "You are not authorized to add updates to this proposal",
      });
    }

    // Process uploaded media (Cloudinary)
    let media = [];

    if (req.files && req.files.length > 0) {
      media = req.files.map((file) => ({
        type: file.mimetype.startsWith("video") ? "video" : "image",
        url: file.path,        // Cloudinary secure URL
        // public_id: file.filename, 
      }));
    }

    // Push update
    proposal.updates.push({
      content: content.trim(),
      media,
      comments: [],
    });

    await proposal.save();

    return res.status(200).json({
      message: "Update added successfully",
      update: proposal.updates.at(-1),
    });

  } catch (error) {
    console.error("Error adding update:", error);
    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};


//  COMMENT ON UPDATE
exports.commentOnUpdate = async (req, res) => {
  try {
    const { proposalId, updateId } = req.params;
    const { content } = req.body;

    if (!content) return res.status(400).json({ message: "Comment content is required" });

    const email = req.payload;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) return res.status(404).json({ message: "Proposal not found" });

    const update = proposal.updates.id(updateId);
    if (!update) return res.status(404).json({ message: "Update not found" });

    // Add comment
    update.comments.push({
      investorId: user._id,
      investorName: user.username,
      investerimg: user.profile,
      content,
    });

    await proposal.save();

    return res.status(200).json({ message: "Comment added", update });
  } catch (error) {
    console.error("Error adding comment:", error);
    return res.status(500).json({ message: "Server Error", error: error.message });
  }
};

exports.getProposalFullDetails = async (req, res) => {
  try {
    const { proposalId } = req.params;

    if (!proposalId) {
      return res.status(400).json({ message: "Proposal ID is required" });
    }

    const proposal = await Proposal.findById(proposalId)
      .populate({
        path: "farmerId",
        select: "username email profile farmName location aboutFarm bio status"
      })
      .populate({
        path: "investments.investorId",
        select: "username email profile"
      });

    if (!proposal) {
      return res.status(404).json({ message: "Proposal not found" });
    }

    // Format Investments
    const investmentDetails = proposal.investments.map((inv) => {
      const expectedProfit =
        (inv.amount * proposal.expectedReturn) / 100;

      return {
        investorId: inv.investorId?._id,
        investorName: inv.investorId?.username,
        investorEmail: inv.investorId?.email,
        investorImage: inv.investorId?.profile,
        investedAmount: inv.amount,
        expectedReturnPercentage: proposal.expectedReturn,
        expectedProfit,
        totalReturnAmount: inv.amount + expectedProfit,
        investedAt: inv.createdAt,
      };
    });

    res.status(200).json({
      proposalId: proposal._id,
      title: proposal.title,
      description: proposal.description,
      category: proposal.category,
      location: proposal.location,
      targetAmount: proposal.targetAmount,
      raisedAmount: proposal.raisedAmount,
      duration: proposal.duration,
      expectedReturn: proposal.expectedReturn,
      risk: proposal.risk,
      status: proposal.status,
      lastDate: proposal.lastDate,

      // Farmer Details
      farmer: {
        id: proposal.farmerId?._id,
        name: proposal.farmerId?.username,
        email: proposal.farmerId?.email,
        profile: proposal.farmerId?.profile,
        farmName: proposal.farmerId?.farmName,
        location: proposal.farmerId?.location,
        aboutFarm: proposal.farmerId?.aboutFarm,
        bio: proposal.farmerId?.bio,
        verificationStatus: proposal.farmerId?.status,
      },

      totalInvestors: proposal.investments.length,
      investments: investmentDetails,
    });
  } catch (error) {
    console.error("GET FULL PROPOSAL ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};
