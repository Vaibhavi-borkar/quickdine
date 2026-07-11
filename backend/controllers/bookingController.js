const asyncHandler = require("express-async-handler");
const Booking = require("../models/Booking");
const Restaurant = require("../models/Restaurant");

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private
const createBooking = asyncHandler(async (req, res) => {
    const { restaurantId, date, time, guests, occasion, specialRequests } = req.body;

    if (!restaurantId || !date || !time || !guests) {
        res.status(400);
        throw new Error("restaurantId, date, time, and guests are required");
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant || restaurant.status !== "approved") {
        res.status(404);
        throw new Error("Restaurant not found or not available for booking");
    }

    if (!restaurant.availableSlots.includes(time)) {
        res.status(400);
        throw new Error("Selected time slot is not offered by this restaurant");
    }

    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const existingBookings = await Booking.find({
        restaurant: restaurant._id,
        date: { $gte: dayStart, $lte: dayEnd },
        time,
        status: "confirmed",
    });

    const bookedSeats = existingBookings.reduce((sum, b) => sum + b.guests, 0);

    if (bookedSeats + Number(guests) > restaurant.totalSeats) {
        res.status(409);
        throw new Error("Not enough seats available for this time slot");
    }

    const booking = await Booking.create({
        user: req.user._id,
        restaurant: restaurant._id,
        date,
        time,
        guests,
        occasion,
        specialRequests,
    });

    const populated = await booking.populate("restaurant", "name slug location address image");

    res.status(201).json({ success: true, booking: populated });
});

// @desc    Get the logged-in user's bookings
// @route   GET /api/bookings/mine
// @access  Private
const getMyBookings = asyncHandler(async (req, res) => {
    const bookings = await Booking.find({ user: req.user._id })
        .populate("restaurant", "name slug location address image")
        .sort({ date: -1, createdAt: -1 });

    res.json({ success: true, count: bookings.length, bookings });
});

// @desc    Get a single booking by id (owner of the booking, restaurant owner, or admin)
// @route   GET /api/bookings/:id
// @access  Private
const getBookingById = asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id).populate(
        "restaurant",
        "name slug location address image owner",
    );

    if (!booking) {
        res.status(404);
        throw new Error("Booking not found");
    }

    const isBookingOwner = booking.user.toString() === req.user._id.toString();
    const isRestaurantOwner = booking.restaurant.owner.toString() === req.user._id.toString();

    if (!isBookingOwner && !isRestaurantOwner && req.user.role !== "admin") {
        res.status(403);
        throw new Error("Not authorized to view this booking");
    }

    res.json({ success: true, booking });
});

// @desc    Cancel a booking
// @route   PATCH /api/bookings/:id/cancel
// @access  Private
const cancelBooking = asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id).populate("restaurant", "owner");

    if (!booking) {
        res.status(404);
        throw new Error("Booking not found");
    }

    const isBookingOwner = booking.user.toString() === req.user._id.toString();
    const isRestaurantOwner = booking.restaurant.owner.toString() === req.user._id.toString();

    if (!isBookingOwner && !isRestaurantOwner && req.user.role !== "admin") {
        res.status(403);
        throw new Error("Not authorized to cancel this booking");
    }

    booking.status = "cancelled";
    await booking.save();

    res.json({ success: true, booking });
});

// @desc    Get all bookings for restaurants owned by the logged-in owner
// @route   GET /api/bookings/owner/mine
// @access  Private (owner)
const getOwnerBookings = asyncHandler(async (req, res) => {
    const restaurants = await Restaurant.find({ owner: req.user._id }).select("_id");
    const restaurantIds = restaurants.map((r) => r._id);

    const bookings = await Booking.find({ restaurant: { $in: restaurantIds } })
        .populate("restaurant", "name slug")
        .populate("user", "name email phone")
        .sort({ date: -1, createdAt: -1 });

    res.json({ success: true, count: bookings.length, bookings });
});

// @desc    Update a booking's status (restaurant owner or admin) - e.g. mark completed
// @route   PATCH /api/bookings/:id/status
// @access  Private (restaurant owner, admin)
const updateBookingStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;

    if (!["confirmed", "completed", "cancelled"].includes(status)) {
        res.status(400);
        throw new Error("status must be one of: confirmed, completed, cancelled");
    }

    const booking = await Booking.findById(req.params.id).populate("restaurant", "owner");

    if (!booking) {
        res.status(404);
        throw new Error("Booking not found");
    }

    const isRestaurantOwner = booking.restaurant.owner.toString() === req.user._id.toString();
    if (!isRestaurantOwner && req.user.role !== "admin") {
        res.status(403);
        throw new Error("Not authorized to update this booking");
    }

    booking.status = status;
    await booking.save();

    res.json({ success: true, booking });
});

module.exports = {
    createBooking,
    getMyBookings,
    getBookingById,
    cancelBooking,
    updateBookingStatus,
    getOwnerBookings,
};
