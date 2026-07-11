const express = require("express");
const {
    createBooking,
    getMyBookings,
    getBookingById,
    cancelBooking,
    updateBookingStatus,
    getOwnerBookings,
} = require("../controllers/bookingController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// Specific routes before the "/:id" catch-all
router.get("/mine", protect, getMyBookings);
router.get("/owner/mine", protect, authorize("owner", "admin"), getOwnerBookings);

router.post("/", protect, createBooking);
router.get("/:id", protect, getBookingById);
router.patch("/:id/cancel", protect, cancelBooking);
router.patch("/:id/status", protect, authorize("owner", "admin"), updateBookingStatus);

module.exports = router;
