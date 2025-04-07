import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});


// ✅ sendMail function
export const sendMail = async ({ to, subject, html }) => {
  try {
    await transporter.sendMail({
      from: `"HR Team" <${process.env.MAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`📨 Mail sent to ${to}`);
  } catch (error) {
    console.error("❌ Error sending mail:", error);
  }
};
