// cron/birthdayJob.js
import cron from "node-cron";
import Employee from "../models/EmployeeAuthModel.js";
import { sendMail } from "../services/mailService.js";

const runBirthdayJob = async () => {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const todayString = `${day}-${month}-${today.getFullYear()}`;

  const employees = await Employee.find();

  for (let emp of employees) {
    if (!emp.DOB) continue;

    const [empDay, empMonth] = emp.DOB.split('-');
    const isBirthdayToday = empDay === day && empMonth === month;

    if (isBirthdayToday && emp.lastBirthdayEmailSent !== todayString) {
      const html = `
        <div style="background-color: #000; color: #fff; font-family: 'Segoe UI', sans-serif; padding: 2rem; border-radius: 12px; max-width: 600px; margin: auto; border: 1px solid #444;">
          <div style="text-align: center;">
            <h1 style="font-size: 2.5rem; margin-bottom: 0.5rem;">🎂 Happy Birthday, ${emp.Employee_Name}!</h1>
            <p style="font-size: 1rem; margin: 0 0 1.5rem;">
              Wishing you a day filled with joy, success, and wonderful memories.<br/>
              May this year bring you closer to your goals!
            </p>
            <p style="font-size: 1rem; font-weight: 600; margin-top: 1.5rem;">
              Enjoy your special day 🎉
            </p>
          </div>
          <hr style="border: none; border-top: 1px solid #333; margin: 2rem 0;">
          <div style="text-align: center; font-size: 0.9rem; color: #aaa;">
            Warm regards, <br/>
            <strong style="color: #fff;">HR Team</strong>
          </div>
        </div>
      `;

      await sendMail({
        to: emp.Office_Email,
        subject: `🎂 Happy Birthday, ${emp.Employee_Name}!`,
        html
      });

      emp.lastBirthdayEmailSent = todayString;
      await emp.save();
      console.log(`✅ Birthday mail sent to: ${emp.Employee_Name}`);
    }
  }
};

// ⏰ Schedule to run at 9:00 AM every day
cron.schedule('00 9 * * *', () => {
  console.log("🎉 Running Birthday Mail Cron at 9:00 AM");
  runBirthdayJob();
});

export default runBirthdayJob;
