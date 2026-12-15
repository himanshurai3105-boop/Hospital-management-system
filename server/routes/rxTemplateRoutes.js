const express = require("express");
const router = express.Router();
const c = require("../controllers/rxTemplateController");
const { protect, authorize } = require("../middleware/authMiddleware");

router.use(protect, authorize("doctor"));
router.get("/", c.list);
router.patch("/settings", c.setEnabled);
router.post("/", c.create);
router.put("/:id", c.update);
router.delete("/:id", c.remove);
router.post("/:id/used", c.markUsed);

module.exports = router;
