const mongoose = require("mongoose");

const restaurantSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
        description: { type: String, required: true },
        cuisine: { type: String, required: true },
        priceRange: {
            type: String,
            enum: ["$", "$$", "$$$", "$$$$"],
            default: "$$",
        },
        rating: { type: Number, default: 0, min: 0, max: 5 },
        reviewCount: { type: Number, default: 0 },
        location: { type: String, required: true },
        address: { type: String, required: true },
        image: { type: String, default: "" },
        chef: { type: String },
        tags: [{ type: String }],
        availableSlots: [{ type: String }],
        totalSeats: { type: Number, required: true, default: 20 },
        featured: { type: Boolean, default: false },
        exclusive: { type: Boolean, default: false },
        owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
        },
    },
    { timestamps: true },
);

restaurantSchema.index({ name: "text", cuisine: "text", location: "text", tags: "text" });

module.exports = mongoose.model("Restaurant", restaurantSchema);
