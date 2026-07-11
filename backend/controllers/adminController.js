const asyncHandler = require("express-async-handler");
const User = require("../models/User");
const Restaurant = require("../models/Restaurant");
const Booking = require("../models/Booking");

// @desc    Get admin dashboard stats
// @route   GET /api/admin/stats
// @access  Private (admin)
const getStats = asyncHandler(async (req, res) => {
    const [totalUsers, totalOwners, totalRestaurants, totalBookings, latestBookings] = await Promise.all([
        User.countDocuments({ role: "user" }),
        User.countDocuments({ role: "owner" }),
        Restaurant.countDocuments(),
        Booking.countDocuments(),
        Booking.find()
            .populate("user", "name email")
            .populate("restaurant", "name")
            .sort({ createdAt: -1 })
            .limit(10),
    ]);

    res.json({
        success: true,
        users: { totalUsers, totalOwners, total: totalUsers + totalOwners },
        restaurants: { total: totalRestaurants },
        bookings: { total: totalBookings },
        latestBookings,
    });
});

// @desc    Get every restaurant regardless of status (for the admin console)
// @route   GET /api/admin/restaurants
// @access  Private (admin)
const getAllRestaurants = asyncHandler(async (req, res) => {
    const restaurants = await Restaurant.find().populate("owner", "name email").sort({ createdAt: -1 });
    res.json({ success: true, count: restaurants.length, restaurants });
});

// @desc    Get restaurants pending approval
// @route   GET /api/admin/restaurants/pending
// @access  Private (admin)
const getPendingRestaurants = asyncHandler(async (req, res) => {
    const restaurants = await Restaurant.find({ status: "pending" })
        .populate("owner", "name email")
        .sort({ createdAt: -1 });

    res.json({ success: true, count: restaurants.length, restaurants });
});

// @desc    Approve or reject a restaurant listing
// @route   PATCH /api/admin/restaurants/:id/status
// @access  Private (admin)
const updateRestaurantStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;

    if (!["approved", "rejected", "pending"].includes(status)) {
        res.status(400);
        throw new Error("status must be one of: approved, rejected, pending");
    }

    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found");
    }

    restaurant.status = status;
    await restaurant.save();

    res.json({ success: true, restaurant });
});

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (admin)
const getUsers = asyncHandler(async (req, res) => {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, users });
});

module.exports = { getStats, getAllRestaurants, getPendingRestaurants, updateRestaurantStatus, getUsers };
