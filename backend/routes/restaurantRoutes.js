const express = require("express");
const {
    getRestaurants,
    getRestaurantBySlug,
    getAvailability,
    createRestaurant,
    updateRestaurant,
    deleteRestaurant,
    getMyRestaurants,
} = require("../controllers/restaurantController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// NOTE: "/owner/mine" must be declared before the "/:slug" route,
// otherwise Express would treat "owner" as a :slug value.
router.get("/owner/mine", protect, authorize("owner", "admin"), getMyRestaurants);

router.get("/", getRestaurants);
router.post("/", protect, authorize("owner", "admin"), createRestaurant);

router.get("/:slug", getRestaurantBySlug);
router.get("/:slug/availability", getAvailability);

router.put("/:id", protect, authorize("owner", "admin"), updateRestaurant);
router.delete("/:id", protect, authorize("owner", "admin"), deleteRestaurant);

module.exports = router;
