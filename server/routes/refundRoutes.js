const express = require("express");
const router = express.Router();
const c = require("../controllers/refundController");
const { protect, authorize } = require("../middleware/authMiddleware");

router.get("/my", protect, authorize("patient"), c.getMyRefunds);
router.post("/:id/retry", protect, authorize("admin"), c.retry);
router.get("/", protect, authorize("admin"), c.listRefunds);

module.exports = router;