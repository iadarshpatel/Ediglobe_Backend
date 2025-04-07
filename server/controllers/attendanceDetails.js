import axios from "axios";
import dotenv from "dotenv";
import Attendance from "../models/AttendanceLogs.js";
import { ApiError } from "../utils/ApiError.js";
import { sendMail } from "../services/mailService.js";

dotenv.config();

const allrecords = async (req, res, next) => {
    try {
        const response = await axios.get(process.env.ATTENDANCE_API_URL);
        const attendanceRecords = response.data;
        res.json(attendanceRecords);
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
}

const attendanceDetailsByEmployeeId = async (req, res, next) => {
    const { employeeId } = req.params;

    if (!employeeId) {
        return next(new ApiError(400, "Employee ID is required"));
    }

    try {
        const response = await axios.get(process.env.ATTENDANCE_API_URL);
        const attendanceRecords = response.data;

        // Filter attendance records by Employee ID
        const employeeAttendance = attendanceRecords.filter(record => record.Employee_Id === employeeId);

        if (employeeAttendance.length === 0) {
            throw new ApiError(400, "No attendance records found for this Employee ID")
        }
        res.json(employeeAttendance);
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

const punches = async (req, res, next) => {
    const { employeeId, userEmail, Employee_Name, clockInTime, clockInAddress, clockOutTime, clockOutAddress, attendanceMarkDate, clockInLatitude, clockInLongitude, clockOutLatitude, clockOutLongitude } = req.body;
    const formatTime = (isoString) => {
        const date = new Date(isoString);
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    };
    try {
        if (!clockOutTime) {
            const newLog = new Attendance({
                Employee_Id: employeeId,
                clockInTime,
                clockInLatitude,
                clockInLongitude,
                clockInAddress,
                attendanceMarkDate,
            });

            await newLog.save();
            const formattedClockInTime = formatTime(clockInTime);
            // ✅ Send clock-in email
            await sendMail({
                to: userEmail,
                subject: '✅ Clock-In Confirmation',
                html: `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
                    <h2 style="color: #2E86C1;">🕒 Clock-In Successful</h2>
                    <p>Hello <strong>${Employee_Name}</strong>,</p>
                    <p>We have recorded your <strong>Clock-In</strong> details as follows:</p>
                    
                    <table style="width: 100%; margin-top: 15px; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 8px; font-weight: bold;">📅 Date:</td>
                        <td style="padding: 8px;">${attendanceMarkDate}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px; font-weight: bold;">⏰ Time:</td>
                        <td style="padding: 8px;">${formattedClockInTime}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px; font-weight: bold;">📍 Location:</td>
                        <td style="padding: 8px;">${clockInAddress}</td>
                      </tr>
                    </table>
              
                    <p style="margin-top: 20px;">If this was not you, please contact HR immediately.</p>
                    <p style="margin-top: 30px; font-size: 14px; color: #999;">This is an automated message from the HR Attendance System.</p>
                  </div>
                `,
              });
              
            return res.status(201).json({ message: "Clock-in successful", log: newLog });
        } else {
            // Clock-out logic
            const updatedLog = await Attendance.findOneAndUpdate(
                {
                    Employee_Id: employeeId,
                    clockOutTime: null,
                    clockOutAddress: null,
                    clockOutLatitude: null,
                    clockOutLongitude: null,
                    attendanceMarkDate,
                },
                {
                    $set: {
                        clockOutTime,
                        clockOutLatitude,
                        clockOutLongitude,
                        clockOutAddress,
                    },
                },
                { new: true }
            );
            if (updatedLog) {
                const formattedClockOutTime  = formatTime(clockOutTime);
                await sendMail({
                    to: userEmail,
                    subject: '✅ Clock-Out Confirmation',
                    html: `
                      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
                        <h2 style="color: #27AE60;">🔚 Clock-Out Successful</h2>
                        <p>Hello <strong>${Employee_Name}</strong>,</p>
                        <p>We have recorded your <strong>Clock-Out</strong> details as follows:</p>
                        
                        <table style="width: 100%; margin-top: 15px; border-collapse: collapse;">
                          <tr>
                            <td style="padding: 8px; font-weight: bold;">📅 Date:</td>
                            <td style="padding: 8px;">${attendanceMarkDate}</td>
                          </tr>
                          <tr>
                            <td style="padding: 8px; font-weight: bold;">⏰ Time:</td>
                            <td style="padding: 8px;">${formattedClockOutTime }</td>
                          </tr>
                          <tr>
                            <td style="padding: 8px; font-weight: bold;">📍 Location:</td>
                            <td style="padding: 8px;">${clockOutAddress}</td>
                          </tr>
                        </table>
                  
                        <p style="margin-top: 20px;">Thank you for your contribution today!</p>
                        <p style="margin-top: 30px; font-size: 14px; color: #999;">This is an automated message from the HR Attendance System.</p>
                      </div>
                    `,
                  });
                  
                return res.status(200).json({ message: "Clock-out successful", log: updatedLog });
            } else {
                return next(new ApiError(404, "No active clock-in log found for this employee. Please clock in first."));
            }
        }
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
}

const allAttendanceLogs = async (res, next) => {
    try {
        const response = await Attendance.find();
        res.json(response);
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

const allAttendanceLogsFetchById = async (req, res, next) => {
    const employeeId = req.params.id;
    try {
        const response = await Attendance.find({ Employee_Id: employeeId })
            .sort({ updatedAt: 1 }); // Sorting by updatedAt in ascending order
        if (response.length === 0) {
            return next(new ApiError(404, "Attendance log not found"));
        }
        res.json(response);
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};


export { allrecords, attendanceDetailsByEmployeeId, punches, allAttendanceLogs, allAttendanceLogsFetchById };