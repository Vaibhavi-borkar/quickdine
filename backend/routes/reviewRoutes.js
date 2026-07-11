const express = require("express");
const { getReviewsForRestaurant, createReview } = require("../controllers/reviewController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/:restaurantId", getReviewsForRestaurant);
router.post("/:restaurantId", protect, createReview);

module.exports = router;
