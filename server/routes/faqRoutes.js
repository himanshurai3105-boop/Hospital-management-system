const express = require("express");
const router = express.Router();
const c = require("../controllers/faqController");
const { protect, authorize } = require("../middleware/authMiddleware");

const admin = [protect, authorize("admin")];

router.get("/", c.getPublicFaqs); // public
router.get("/admin", ...admin, c.getAdminFaqs);
router.post("/import", ...admin, c.importFaqs);
router.post("/", ...admin, c.createFaq);
router.put("/:id/move", ...admin, c.moveFaq);
router.put("/:id", ...admin, c.updateFaq);
router.delete("/:id", ...admin, c.deleteFaq);

module.exports = router;