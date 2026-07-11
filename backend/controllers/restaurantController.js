const asyncHandler = require("express-async-handler");
const Restaurant = require("../models/Restaurant");
const Booking = require("../models/Booking");

const slugify = (text) =>
    text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/'/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

// @desc    Get all approved restaurants (with search, cuisine filter, featured filter, pagination)
// @route   GET /api/restaurants
// @access  Public
const getRestaurants = asyncHandler(async (req, res) => {
    const { search, cuisine, priceRange, featured, exclusive, sort, page = 1, limit = 12 } = req.query;

    const query = { status: "approved" };

    if (search) {
        query.$text = { $search: search };
    }

    // cuisine / priceRange may arrive as a single value or repeated query params (?cuisine=A&cuisine=B)
    const cuisineList = Array.isArray(cuisine) ? cuisine : cuisine ? [cuisine] : [];
    if (cuisineList.length > 0) {
        query.cuisine = { $in: cuisineList.map((c) => new RegExp(`^${c}$`, "i")) };
    }

    const priceList = Array.isArray(priceRange) ? priceRange : priceRange ? [priceRange] : [];
    if (priceList.length > 0) {
        query.priceRange = { $in: priceList };
    }

    if (featured === "true") {
        query.featured = true;
    }
    if (exclusive === "true") {
        query.exclusive = true;
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(parseInt(limit, 10) || 12, 50);
    const skip = (pageNum - 1) * limitNum;

    let sortStage = { featured: -1, rating: -1 };
    if (sort === "price_low") {
        sortStage = { priceRange: 1 };
    } else if (sort === "price_high") {
        sortStage = { priceRange: -1 };
    }

    const [restaurants, total] = await Promise.all([
        Restaurant.find(query).sort(sortStage).skip(skip).limit(limitNum),
        Restaurant.countDocuments(query),
    ]);

    res.json({
        success: true,
        count: restaurants.length,
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        restaurants,
    });
});

// @desc    Get a single restaurant by slug
// @route   GET /api/restaurants/:slug
// @access  Public
const getRestaurantBySlug = asyncHandler(async (req, res) => {
    const restaurant = await Restaurant.findOne({ slug: req.params.slug });

    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found");
    }

    res.json({ success: true, restaurant });
});

// @desc    Get available time slots for a restaurant on a given date
// @route   GET /api/restaurants/:slug/availability?date=YYYY-MM-DD
// @access  Public
const getAvailability = asyncHandler(async (req, res) => {
    const { date } = req.query;
    const restaurant = await Restaurant.findOne({ slug: req.params.slug });

    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found");
    }

    if (!date) {
        res.status(400);
        throw new Error("A 'date' query parameter (YYYY-MM-DD) is required");
    }

    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const bookingsForDay = await Booking.find({
        restaurant: restaurant._id,
        date: { $gte: dayStart, $lte: dayEnd },
        status: "confirmed",
    });

    const bookedSeatsBySlot = bookingsForDay.reduce((acc, booking) => {
        acc[booking.time] = (acc[booking.time] || 0) + booking.guests;
        return acc;
    }, {});

    const availability = restaurant.availableSlots.map((time) => {
        const bookedSeats = bookedSeatsBySlot[time] || 0;
        const availableSeats = Math.max(restaurant.totalSeats - bookedSeats, 0);
        return {
            time,
            availableSeats,
            isAvailable: availableSeats > 0,
        };
    });

    res.json({ success: true, availability });
});

// @desc    Create a new restaurant listing (goes in as "pending")
// @route   POST /api/restaurants
// @access  Private (owner, admin)
const createRestaurant = asyncHandler(async (req, res) => {
    const { name, description, cuisine, priceRange, location, address, image, chef, tags, availableSlots, totalSeats } =
        req.body;

    if (!name || !description || !cuisine || !location || !address) {
        res.status(400);
        throw new Error("name, description, cuisine, location, and address are required");
    }

    let slug = slugify(name);
    const existing = await Restaurant.findOne({ slug });
    if (existing) {
        slug = `${slug}-${Date.now().toString(36)}`;
    }

    const restaurant = await Restaurant.create({
        name,
        slug,
        description,
        cuisine,
        priceRange,
        location,
        address,
        image,
        chef,
        tags,
        availableSlots,
        totalSeats,
        owner: req.user._id,
        status: req.user.role === "admin" ? "approved" : "pending",
    });

    res.status(201).json({ success: true, restaurant });
});

// @desc    Update a restaurant (owner of the listing, or admin)
// @route   PUT /api/restaurants/:id
// @access  Private (owner, admin)
const updateRestaurant = asyncHandler(async (req, res) => {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found");
    }

    const isOwner = restaurant.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
        res.status(403);
        throw new Error("Not authorized to update this restaurant");
    }

    const updatableFields = [
        "name",
        "description",
        "cuisine",
        "priceRange",
        "location",
        "address",
        "image",
        "chef",
        "tags",
        "availableSlots",
        "totalSeats",
        "featured",
        "exclusive",
    ];

    updatableFields.forEach((field) => {
        if (req.body[field] !== undefined) {
            restaurant[field] = req.body[field];
        }
    });

    // Non-admin edits to an already-approved listing go back for re-approval
    if (!isOwner === false && req.user.role !== "admin" && restaurant.status === "approved") {
        restaurant.status = "pending";
    }

    await restaurant.save();

    res.json({ success: true, restaurant });
});

// @desc    Delete a restaurant (owner of the listing, or admin)
// @route   DELETE /api/restaurants/:id
// @access  Private (owner, admin)
const deleteRestaurant = asyncHandler(async (req, res) => {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found");
    }

    const isOwner = restaurant.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
        res.status(403);
        throw new Error("Not authorized to delete this restaurant");
    }

    await restaurant.deleteOne();

    res.json({ success: true, message: "Restaurant removed" });
});

// @desc    Get all restaurants owned by the logged-in owner
// @route   GET /api/restaurants/owner/mine
// @access  Private (owner)
const getMyRestaurants = asyncHandler(async (req, res) => {
    const restaurants = await Restaurant.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, count: restaurants.length, restaurants });
});

module.exports = {
    getRestaurants,
    getRestaurantBySlug,
    getAvailability,
    createRestaurant,
    updateRestaurant,
    deleteRestaurant,
    getMyRestaurants,
};
