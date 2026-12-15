const mongoose = require("mongoose");
const RxTemplate = require("../models/RxTemplate");
const Medicine = require("../models/Medicine");
const LabTest = require("../models/LabTest");
const User = require("../models/User");

const MAX_TEMPLATES = 50;
const fail = (status, message) => Object.assign(new Error(message), { status });
const sendError = (res, error, fallback) => {
  if (error.status) return res.status(error.status).json({ message: error.message });
  if (error.code === 11000) return res.status(409).json({ message: "You already have a template with this name" });
  if (error.name === "ValidationError") return res.status(400).json({ message: "Please check the template details" });
  console.error(error);
  return res.status(500).json({ message: fallback });
};

const txt = (v, max = 2000) => (v == null ? undefined : String(v).trim().slice(0, max) || undefined);

const POPULATE = [
  { path: "medicines.medicine", select: "name price stock" },
  { path: "labTests.test", select: "name category isActive" },
];

// Body se saaf data: sirf maujood medicines aur chalu lab tests
const cleanBody = async (body) => {
  const name = txt(body.name, 60);
  if (!name) throw fail(400, "Template name is required");

  const medIn = Array.isArray(body.medicines) ? body.medicines.slice(0, 30) : [];
  const medIds = medIn.map((m) => m?.medicine).filter((id) => mongoose.isValidObjectId(id));
  const found = new Set((await Medicine.find({ _id: { $in: medIds } }).select("_id").lean()).map((m) => String(m._id)));
  const seenMed = new Set();
  const medicines = [];
  for (const m of medIn) {
    const id = String(m?.medicine || "");
    if (!found.has(id) || seenMed.has(id)) continue;
    seenMed.add(id);
    const q = Number(m.quantity);
    medicines.push({ medicine: id, quantity: Number.isInteger(q) && q >= 1 && q <= 100 ? q : 1 });
  }

  const labIn = Array.isArray(body.labTests) ? body.labTests.slice(0, 20) : [];
  const labIds = labIn.map((t) => t?.test).filter((id) => mongoose.isValidObjectId(id));
  const active = new Set(
    (await LabTest.find({ _id: { $in: labIds }, isActive: { $ne: false } }).select("_id").lean()).map((t) => String(t._id))
  );
  const seenLab = new Set();
  const labTests = [];
  for (const t of labIn) {
    const id = String(t?.test || "");
    if (!active.has(id) || seenLab.has(id)) continue;
    seenLab.add(id);
    labTests.push({
      test: id,
      priority: t.priority === "urgent" ? "urgent" : "routine",
      instructions: txt(t.instructions, 500),
    });
  }

  let followUpDays;
  if (body.followUpDays !== undefined && body.followUpDays !== null && body.followUpDays !== "") {
    const d = Number(body.followUpDays);
    if (!Number.isInteger(d) || d < 0 || d > 365) throw fail(400, "Follow-up days must be between 0 and 365");
    followUpDays = d;
  }

  return {
    name,
    diagnosis: txt(body.diagnosis),
    prescription: txt(body.prescription),
    notes: txt(body.notes),
    followUpDays,
    medicines,
    labTests,
  };
};

// GET /api/rx-templates  -> { enabled, templates }
exports.list = async (req, res) => {
  try {
    const me = await User.findById(req.user._id).select("rxTemplatesEnabled").lean();
    const templates = await RxTemplate.find({ doctor: req.user._id })
      .populate(POPULATE)
      .sort({ usedCount: -1, name: 1 })
      .lean();
    res.json({ enabled: !!me?.rxTemplatesEnabled, templates });
  } catch (error) {
    sendError(res, error, "Could not load templates");
  }
};

// PATCH /api/rx-templates/settings  { enabled }
exports.setEnabled = async (req, res) => {
  try {
    const enabled = req.body?.enabled === true;
    await User.updateOne({ _id: req.user._id }, { $set: { rxTemplatesEnabled: enabled } });
    res.json({ enabled });
  } catch (error) {
    sendError(res, error, "Could not update the setting");
  }
};

// POST /api/rx-templates
exports.create = async (req, res) => {
  try {
    if ((await RxTemplate.countDocuments({ doctor: req.user._id })) >= MAX_TEMPLATES) {
      throw fail(400, `You can keep up to ${MAX_TEMPLATES} templates. Delete one to add another.`);
    }
    const data = await cleanBody(req.body || {});
    const t = await RxTemplate.create({ ...data, doctor: req.user._id });
    res.status(201).json(await RxTemplate.findById(t._id).populate(POPULATE).lean());
  } catch (error) {
    sendError(res, error, "Could not save the template");
  }
};

// Khaali chhoda gaya field purani value hata de ($unset), baaki $set
const toUpdate = (data) => {
  const $set = {};
  const $unset = {};
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) $unset[k] = 1;
    else $set[k] = v;
  }
  return Object.keys($unset).length ? { $set, $unset } : { $set };
};

// PUT /api/rx-templates/:id
exports.update = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, "Template not found");
    const data = await cleanBody(req.body || {});
    const t = await RxTemplate.findOneAndUpdate(
      { _id: req.params.id, doctor: req.user._id },
      toUpdate(data),
      { new: true, runValidators: true }
    ).populate(POPULATE);
    if (!t) throw fail(404, "Template not found");
    res.json(t);
  } catch (error) {
    sendError(res, error, "Could not update the template");
  }
};

// DELETE /api/rx-templates/:id
exports.remove = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, "Template not found");
    const r = await RxTemplate.deleteOne({ _id: req.params.id, doctor: req.user._id });
    if (!r.deletedCount) throw fail(404, "Template not found");
    res.json({ message: "Template deleted" });
  } catch (error) {
    sendError(res, error, "Could not delete the template");
  }
};

// POST /api/rx-templates/:id/used  (sabse zyada use hone wale upar dikhte hain)
exports.markUsed = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, "Template not found");
    await RxTemplate.updateOne(
      { _id: req.params.id, doctor: req.user._id },
      { $inc: { usedCount: 1 }, $set: { lastUsedAt: new Date() } }
    );
    res.json({ ok: true });
  } catch (error) {
    sendError(res, error, "Could not update the template");
  }
};
