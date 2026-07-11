const asyncHandler = require("express-async-handler");
const Review = require("../models/Review");
const Restaurant = require("../models/Restaurant");
const Booking = require("../models/Booking");

const recalculateRestaurantRating = async (restaurantId) => {
    const stats = await Review.aggregate([
        { $match: { restaurant: restaurantId } },
        { $group: { _id: "$restaurant", avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);

    const { avgRating = 0, count = 0 } = stats[0] || {};

    await Restaurant.findByIdAndUpdate(restaurantId, {
        rating: Math.round(avgRating * 10) / 10,
        reviewCount: count,
    });
};

// @desc    Get all reviews for a restaurant
// @route   GET /api/reviews/:restaurantId
// @access  Public
const getReviewsForRestaurant = asyncHandler(async (req, res) => {
    const reviews = await Review.find({ restaurant: req.params.restaurantId }).sort({ createdAt: -1 });
    res.json({ success: true, count: reviews.length, reviews });
});

// @desc    Create a review for a restaurant (must have a completed/confirmed booking)
// @route   POST /api/reviews/:restaurantId
// @access  Private
const createReview = asyncHandler(async (req, res) => {
    const { rating, comment, visitedDate } = req.body;
    const { restaurantId } = req.params;

    if (!rating || !comment) {
        res.status(400);
        throw new Error("rating and comment are required");
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found");
    }

    const hasBooking = await Booking.exists({
        user: req.user._id,
        restaurant: restaurantId,
        status: { $in: ["confirmed", "completed"] },
    });

    if (!hasBooking) {
        res.status(403);
        throw new Error("You can only review restaurants you have booked");
    }

    const existingReview = await Review.findOne({ restaurant: restaurantId, user: req.user._id });
    if (existingReview) {
        res.status(400);
        throw new Error("You have already reviewed this restaurant");
    }

    const review = await Review.create({
        restaurant: restaurantId,
        user: req.user._id,
        userName: req.user.name,
        rating,
        comment,
        visitedDate,
    });

    await recalculateRestaurantRating(restaurant._id);

    res.status(201).json({ success: true, review });
});

module.exports = { getReviewsForRestaurant, createReview };
