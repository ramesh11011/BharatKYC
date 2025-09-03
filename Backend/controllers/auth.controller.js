import User from "../models/User.js";
import otpGenerator from "otp-generator";
import jwt from "jsonwebtoken";

// Send OTP
export const sendOTP = async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ message: "Phone number required" });

  let otp = otpGenerator.generate(6, { digits: true, alphabets: false, specialChars: false });

  try {
    let user = await User.findOne({ phone });
    if (!user) {
      user = new User({ phone, otp });
    } else {
      user.otp = otp;
    }
    await user.save();

    // In real app -> send via SMS API like Twilio, MSG91
    console.log(`📲 OTP for ${phone} is ${otp}`);

    res.json({ success: true, message: "OTP sent successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Verify OTP
export const verifyOTP = async (req, res) => {
  const { phone, otp } = req.body;
  try {
    const user = await User.findOne({ phone });
    if (!user || user.otp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    user.isVerified = true;
    user.otp = null; // clear OTP after use
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.json({ success: true, token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};