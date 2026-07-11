const express = require("express");
const {
    getStats,
    getAllRestaurants,
    getPendingRestaurants,
    updateRestaurantStatus,
    getUsers,
} = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// Every route in this file is admin-only
router.use(protect, authorize("admin"));

router.get("/stats", getStats);
router.get("/restaurants", getAllRestaurants);
router.get("/restaurants/pending", getPendingRestaurants);
router.patch("/restaurants/:id/status", updateRestaurantStatus);
router.get("/users", getUsers);

module.exports = router;
