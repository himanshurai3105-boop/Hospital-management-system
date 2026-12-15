const multer = require("multer");
const cloudinary = require("../config/cloudinary");

// Profile photo seedha Cloudinary par (pehle "multer-storage-cloudinary" package tha;
// woh Cloudinary ka purana, security warning wala version maangta tha, isliye ye chhota apna code)
const UPLOAD_OPTIONS = {
  folder: "hospital-profiles",
  allowed_formats: ["jpg", "jpeg", "png", "webp"],
  transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }],
};

const cloudinaryStorage = {
  _handleFile(req, file, cb) {
    const stream = cloudinary.uploader.upload_stream(UPLOAD_OPTIONS, (err, result) => {
      if (err) return cb(err);
      // req.file.path = photo ka URL (controller yahi use karta hai)
      cb(null, { path: result.secure_url, filename: result.public_id, size: result.bytes });
    });
    file.stream.on("error", cb);
    file.stream.pipe(stream);
  },
  _removeFile(req, file, cb) {
    if (!file.filename) return cb(null);
    cloudinary.uploader.destroy(file.filename, () => cb(null));
  },
};

const upload = multer({
  storage: cloudinaryStorage,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB max
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp)$/.test(file.mimetype)) return cb(null, true);
    const err = new Error("Only JPG, PNG or WEBP photos are allowed");
    err.status = 400;
    cb(err);
  },
});

module.exports = upload;
