/**
 * Seeds the database with demo users, restaurants, and bookings so the
 * frontend has real data to hit instead of its built-in mock fixtures.
 *
 * Usage:
 *   npm run seed           populate the database
 *   npm run seed:destroy   wipe all collections
 */
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Restaurant = require("../models/Restaurant");
const Booking = require("../models/Booking");
const Review = require("../models/Review");

const users = [
    { name: "Alex Mercer", email: "owner@example.com", password: "password123", phone: "+01234567788", role: "owner" },
    { name: "Admin User", email: "admin@example.com", password: "password123", phone: "+01234567789", role: "admin" },
    { name: "Emily Watson", email: "emily@example.com", password: "password123", phone: "+01234567790", role: "user" },
];

const restaurantSeed = [
    {
        name: "L'Essence",
        description:
            "An intimate, Parisian-inspired fine dining chamber wrapped in dark velvet and soft golden candle glow. L'Essence specializes in meticulous plating of haute gastronomy.",
        cuisine: "French",
        priceRange: "$$$$",
        location: "Manhattan, NY",
        address: "115 Greenwich St, New York, NY 10006",
        image: "/restaurant_5.png",
        chef: "Jean-Luc Picard",
        tags: ["Romantic", "Velvet Booths", "Candlelit", "Haute Cuisine"],
        availableSlots: ["18:00", "19:00", "20:00", "21:00", "22:00"],
        totalSeats: 45,
        featured: true,
        exclusive: false,
        status: "approved",
    },
    {
        name: "Terraza Cielo",
        description:
            "A sun-drenched rooftop oasis celebrating Italian and Mediterranean lifestyles, serving hand-crafted pastas and coastal seafood paired with bright botanical cocktails.",
        cuisine: "Italian",
        priceRange: "$$$",
        location: "Manhattan, NY",
        address: "244 Fifth Ave Rooftop, New York, NY 10001",
        image: "/restaurant_3.jpg",
        chef: "Elena Rossi",
        tags: ["Rooftop", "Skyline Views", "Handmade Pasta", "Craft Cocktails"],
        availableSlots: ["12:00", "13:00", "17:00", "18:00", "19:00", "20:00", "21:00"],
        totalSeats: 30,
        featured: true,
        exclusive: false,
        status: "approved",
    },
    {
        name: "Kuro Omakase",
        description:
            "An atmospheric, moody sanctuary of premium Japanese gastronomy, seated at a dark, polished basalt-stone counter for a deeply focused sushi omakase.",
        cuisine: "Japanese",
        priceRange: "$$$$",
        location: "Manhattan, NY",
        address: "18 Orchard St, New York, NY 10002",
        image: "/restaurant_2.jpg",
        chef: "Kenji Sato",
        tags: ["Omakase", "Basalt Counter", "Japanese", "Zen Atmosphere"],
        availableSlots: ["18:00", "20:30"],
        totalSeats: 25,
        featured: true,
        exclusive: true,
        status: "approved",
    },
    {
        name: "Flora Garden",
        description:
            "A bright, airy conservatory celebrating organic, plant-forward gastronomy under glass ceilings surrounded by floor-to-ceiling botanicals.",
        cuisine: "Vegetarian",
        priceRange: "$$$",
        location: "Manhattan, NY",
        address: "90 Grand St, New York, NY 10013",
        image: "/restaurant_6.png",
        chef: "Chloe Mercer",
        tags: ["Plant-Based", "Glasshouse", "Organic", "Bright & Airy"],
        availableSlots: ["11:30", "13:00", "14:30", "17:30", "19:00", "20:30"],
        totalSeats: 40,
        featured: false,
        exclusive: false,
        status: "approved",
    },
    {
        name: "Ember Grille",
        description:
            "An upscale modern steakhouse with exposed brick walls and leather booths, offering Prime dry-aged cuts grilled over live hickory and cherrywood embers.",
        cuisine: "Steakhouse",
        priceRange: "$$$$",
        location: "Manhattan, NY",
        address: "320 Bowery, New York, NY 10012",
        image: "/restaurant_1.png",
        chef: "Marcus Vance",
        tags: ["Dry-Aged Beef", "Wood Fire", "Moody Lighting", "Wine Room"],
        availableSlots: ["17:00", "18:00", "19:00", "20:00", "21:00", "22:00"],
        totalSeats: 35,
        featured: false,
        exclusive: false,
        status: "approved",
    },
    {
        name: "L'Artiste",
        description:
            "An avant-garde journey through modern French gastronomy, blending classic French culinary foundations with contemporary visual artistry.",
        cuisine: "French",
        priceRange: "$$$$",
        location: "Manhattan, NY",
        address: "420 Mercer St, New York, NY 10003",
        image: "/restaurant_4.png",
        chef: "Jean-Pierre Dubois",
        tags: ["Michelin Star", "Fine Dining", "Tasting Menu", "Romantic"],
        availableSlots: ["17:00", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30"],
        totalSeats: 20,
        featured: true,
        exclusive: true,
        status: "approved",
    },
];

const slugify = (text) =>
    text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/'/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

const destroyData = async () => {
    await Promise.all([Booking.deleteMany(), Review.deleteMany(), Restaurant.deleteMany(), User.deleteMany()]);
    console.log("All collections cleared.");
};

const importData = async () => {
    await destroyData();

    const createdUsers = await User.create(users);
    const owner = createdUsers.find((u) => u.role === "owner");
    const diner = createdUsers.find((u) => u.role === "user");

    const createdRestaurants = await Restaurant.create(
        restaurantSeed.map((r) => ({ ...r, slug: slugify(r.name), owner: owner._id })),
    );

    const lEssence = createdRestaurants.find((r) => r.name === "L'Essence");

    await Booking.create({
        user: diner._id,
        restaurant: lEssence._id,
        date: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
        time: "20:00",
        guests: 2,
        status: "confirmed",
    });

    await Review.create({
        restaurant: lEssence._id,
        user: diner._id,
        userName: diner.name,
        rating: 5,
        comment: "Absolutely phenomenal experience! The ambiance was perfect, and the food was cooked to perfection.",
    });

    console.log("Seed data imported successfully:");
    console.log(`  Users: ${createdUsers.length}`);
    console.log(`  Restaurants: ${createdRestaurants.length}`);
    console.log("\nDemo login credentials:");
    users.forEach((u) => console.log(`  ${u.role.padEnd(6)} -> ${u.email} / ${u.password}`));
};

const run = async () => {
    await connectDB();

    if (process.argv.includes("--destroy")) {
        await destroyData();
    } else {
        await importData();
    }

    await mongoose.connection.close();
    process.exit(0);
};

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
