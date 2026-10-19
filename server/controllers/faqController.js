const mongoose = require("mongoose");
const Faq = require("../models/Faq");

const isStr = (v) => typeof v === "string";
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const fail = (status, message) => Object.assign(new Error(message), { status });
const sendError = (res, error, fallback) => {
  if (error.status) return res.status(error.status).json({ message: error.message });
  console.error(error);
  return res.status(500).json({ message: fallback });
};
const validId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw fail(400, "Invalid FAQ");
};

// partial=true: update mein sirf bheje gaye fields jaanche jaate hain
const readFields = (b, partial = false) => {
  const out = {};
  const need = (cond, msg) => {
    if (!cond) throw fail(400, msg);
  };
  if (!partial || b.category !== undefined) {
    const v = isStr(b.category) ? b.category.trim() : "";
    need(v.length >= 2 && v.length <= 40, "Category must be 2 to 40 characters");
    out.category = v;
  }
  if (!partial || b.question !== undefined) {
    const v = isStr(b.question) ? b.question.trim() : "";
    need(v.length >= 5 && v.length <= 200, "Question must be 5 to 200 characters");
    out.question = v;
  }
  if (!partial || b.answer !== undefined) {
    const v = isStr(b.answer) ? b.answer.trim() : "";
    need(v.length >= 5 && v.length <= 2000, "Answer must be 5 to 2000 characters");
    out.answer = v;
  }
  if (b.isActive !== undefined) out.isActive = !!b.isActive;
  return out;
};

const questionTaken = (question, exceptId) =>
  Faq.exists({
    question: new RegExp(`^${esc(question)}$`, "i"),
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });

const nextOrder = async () => {
  const last = await Faq.findOne().sort({ order: -1 }).select("order").lean();
  return last ? last.order + 1 : 0;
};

// GET /api/faqs   (public)
// configured=false: abhi database mein FAQ set nahi hue, website code wale default dikhayegi
exports.getPublicFaqs = async (req, res) => {
  try {
    const total = await Faq.countDocuments();
    const items = await Faq.find({ isActive: true })
      .sort({ order: 1, createdAt: 1 })
      .select("category question answer")
      .lean();
    res.json({ configured: total > 0, items });
  } catch (error) {
    sendError(res, error, "Could not load FAQs");
  }
};

// GET /api/faqs/admin
exports.getAdminFaqs = async (req, res) => {
  try {
    res.json(await Faq.find().sort({ order: 1, createdAt: 1 }).lean());
  } catch (error) {
    sendError(res, error, "Could not load FAQs");
  }
};

// POST /api/faqs
exports.createFaq = async (req, res) => {
  try {
    const f = readFields(req.body || {});
    if (await questionTaken(f.question)) throw fail(409, "This question already exists");
    const faq = await Faq.create({ ...f, order: await nextOrder() });
    res.status(201).json(faq);
  } catch (error) {
    sendError(res, error, "Could not add FAQ");
  }
};

// PUT /api/faqs/:id
exports.updateFaq = async (req, res) => {
  try {
    validId(req.params.id);
    const faq = await Faq.findById(req.params.id);
    if (!faq) throw fail(404, "FAQ not found");
    const f = readFields(req.body || {}, true);
    if (f.question && (await questionTaken(f.question, faq._id))) throw fail(409, "This question already exists");
    Object.assign(faq, f);
    await faq.save();
    res.json(faq);
  } catch (error) {
    sendError(res, error, "Could not update FAQ");
  }
};

// DELETE /api/faqs/:id
exports.deleteFaq = async (req, res) => {
  try {
    validId(req.params.id);
    const faq = await Faq.findByIdAndDelete(req.params.id);
    if (!faq) throw fail(404, "FAQ not found");
    res.json({ message: "FAQ deleted" });
  } catch (error) {
    sendError(res, error, "Could not delete FAQ");
  }
};

// PUT /api/faqs/:id/move   { dir: "up" | "down" }   (usi category ke andar)
exports.moveFaq = async (req, res) => {
  try {
    validId(req.params.id);
    const dir = req.body?.dir === "up" ? -1 : req.body?.dir === "down" ? 1 : 0;
    if (!dir) throw fail(400, "Invalid direction");

    const all = await Faq.find().sort({ order: 1, createdAt: 1 }).select("_id category").lean();
    const i = all.findIndex((f) => String(f._id) === req.params.id);
    if (i === -1) throw fail(404, "FAQ not found");

    let j = i + dir;
    while (j >= 0 && j < all.length && all[j].category !== all[i].category) j += dir;
    if (j < 0 || j >= all.length) return res.json({ ok: true }); // pehle/aakhri par hai

    const ids = all.map((f) => String(f._id));
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await Faq.bulkWrite(ids.map((id, idx) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: idx } } } })));
    res.json({ ok: true });
  } catch (error) {
    sendError(res, error, "Could not move FAQ");
  }
};

// POST /api/faqs/import   { items: [{category, question, answer}] }   (jo pehle se hain unhe chhodta hai)
exports.importFaqs = async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 100) : [];
    if (!items.length) throw fail(400, "Nothing to import");

    let order = await nextOrder();
    let added = 0;
    for (const it of items) {
      let f;
      try {
        f = readFields(it);
      } catch (e) {
        continue;
      }
      if (await questionTaken(f.question)) continue;
      await Faq.create({ ...f, order: order++ });
      added += 1;
    }
    res.json({ message: `${added} FAQ(s) imported`, added });
  } catch (error) {
    sendError(res, error, "Could not import FAQs");
  }
};