const crypto = require("crypto");
const User = require("../models/User");
const { sendMail, sendMailSafe, mailConfigured, layout, appUrl } = require("../utils/mailer");

const hash = (t) => crypto.createHash("sha256").update(t).digest("hex");
const strongPw = (p) =>
  typeof p === "string" && p.length >= 8 && p.length <= 72 &&
  /[A-Z]/.test(p) && /[a-z]/.test(p) && /[0-9]/.test(p) && /[^A-Za-z0-9]/.test(p);

// POST /api/auth/forgot-password   { email }
exports.forgotPassword = async (req, res) => {
  // Email register hai ya nahi, ye kabhi nahi batate (hamesha ek jaisa jawab)
  const generic = { message: "If this email is registered, a reset link has been sent. Please check your inbox and spam folder." };
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!email || email.length > 120) return res.status(400).json({ message: "Please enter your email" });

    if (!mailConfigured()) {
      console.error("forgot-password: email service is not configured");
      return res.status(503).json({ message: "Email service is not set up yet. Please contact the hospital." });
    }

    const user = await User.findOne({ email }).select("+passwordResetSentAt");
    if (!user || user.isActive === false) return res.json(generic);
    if (user.passwordResetSentAt && Date.now() - user.passwordResetSentAt.getTime() < 60 * 1000) return res.json(generic);

    const token = crypto.randomBytes(32).toString("hex");
    await User.updateOne(
      { _id: user._id },
      { $set: { passwordResetToken: hash(token), passwordResetExpires: new Date(Date.now() + 30 * 60 * 1000), passwordResetSentAt: new Date() } }
    );

    try {
      await sendMail({
        to: user.email,
        subject: "Reset your password",
        html: layout(
          "Reset your password",
          `<p>Hello ${user.name ? user.name.replace(/[<>&]/g, "") : ""},</p><p>We received a request to reset your password. This link works for <strong>30 minutes</strong> and only once. If you did not ask for this, you can ignore this email.</p>`,
          { url: `${appUrl()}/reset-password/${token}`, label: "Reset password" }
        ),
      });
    } catch (e) {
      console.error("Reset email failed:", e.message);
    }
    res.json(generic);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};

// POST /api/auth/reset-password/:token   { password }
exports.resetPassword = async (req, res) => {
  try {
    const token = String(req.params.token || "");
    if (!/^[a-f0-9]{64}$/.test(token)) return res.status(400).json({ message: "This reset link is invalid or has expired." });
    if (!strongPw(req.body?.password)) {
      return res.status(400).json({
        message: "Password must be 8 to 72 characters with an uppercase letter, a lowercase letter, a number and a special character",
      });
    }

    const user = await User.findOne({ passwordResetToken: hash(token), passwordResetExpires: { $gt: new Date() } });
    if (!user || user.isActive === false) return res.status(400).json({ message: "This reset link is invalid or has expired." });

    user.password = req.body.password; // pre-save hook hash karega
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.passwordChangedAt = new Date(Date.now() - 1000); // naya login token iske baad ka hoga
    await user.save();

    sendMailSafe({
      to: user.email,
      subject: "Your password was changed",
      html: layout("Password changed", "<p>Your password was just changed. If this was not you, please contact the hospital immediately.</p>"),
    });
    res.json({ message: "Password updated. You can log in now." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};