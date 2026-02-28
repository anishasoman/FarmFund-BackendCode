const Review = require("../models/reviewModel");
const User = require("../models/userModel");

// POST: Add a review
exports.addReview = async (req, res) => {
  try {
    const { review, rating } = req.body;
    const email = req.payload; // from jwtMiddleware

    if (!review || !rating) {
      return res.status(400).json({ message: "Review and rating are required" });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const newReview = new Review({
      userId: user._id,
      username: user.username,
      userImage: user.profile,
      review,
      rating,
    });

    await newReview.save();
    res.status(201).json({ message: "Review submitted successfully", review: newReview });
  } catch (err) {
    console.error("ADD REVIEW ERROR:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET: All reviews (latest first)
exports.getAllReviews = async (req, res) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 });
    res.status(200).json(reviews);
  } catch (err) {
    console.error("GET REVIEWS ERROR:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
