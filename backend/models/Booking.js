const mongoose = require("mongoose");
const crypto = require("crypto");

const bookingSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true },
        date: { type: Date, required: true },
        time: { type: String, required: true },
        guests: { type: Number, required: true, min: 1 },
        occasion: { type: String, default: "" },
        specialRequests: { type: String, default: "" },
        status: {
            type: String,
            enum: ["confirmed", "cancelled", "completed"],
            default: "confirmed",
        },
        bookingId: {
            type: String,
            unique: true,
            default: () => `GR-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        },
    },
    { timestamps: true },
);

module.exports = mongoose.model("Booking", bookingSchema);
