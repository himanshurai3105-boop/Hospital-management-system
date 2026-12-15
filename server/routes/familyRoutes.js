const express = require("express");
const router = express.Router();
const c = require("../controllers/familyController");
const { protect, authorize } = require("../middleware/authMiddleware");

router.use(protect, authorize("patient"));
router.get("/", c.list);
router.get("/timeline", c.timeline);
router.post("/", c.create);
router.put("/:id", c.update);
router.delete("/:id", c.remove);

module.exports = router;
