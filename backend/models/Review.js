const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
    {
        restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true },
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        userName: { type: String, required: true },
        rating: { type: Number, required: true, min: 1, max: 5 },
        comment: { type: String, required: true, trim: true },
        visitedDate: { type: Date, default: Date.now },
    },
    { timestamps: true },
);

reviewSchema.index({ restaurant: 1, user: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);
