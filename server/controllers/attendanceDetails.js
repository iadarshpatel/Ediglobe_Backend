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
    try {
        const {
            employeeId,
            userEmail,
            Employee_Name,
            clockInTime,
            clockInAddress,
            clockOutTime,
            clockOutAddress,
            attendanceMarkDate,
            clockInLatitude,
            clockInLongitude,
            clockOutLatitude,
            clockOutLongitude
        } = req.body;

        // Utility function for time formatting
        const formatTime = (isoString) => {
            const date = new Date(isoString);
            return date.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            });
        };

        // Common email template structure
        const generateEmailTemplate = (type, name, date, time, address) => `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
                <h2 style="color: ${type === 'in' ? '#2E86C1' : '#27AE60'};">${type === 'in' ? '🕒 Clock-In' : '🔚 Clock-Out'} Successful</h2>
                <p>Hello <strong>${name}</strong>,</p>
                <p>We have recorded your <strong>Clock-${type === 'in' ? 'In' : 'Out'}</strong> details as follows:</p>
                
                <table style="width: 100%; margin-top: 15px; border-collapse: collapse;">
                    <tr>
                        <td style="padding: 8px; font-weight: bold;">📅 Date:</td>
                        <td style="padding: 8px;">${date}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; font-weight: bold;">⏰ Time:</td>
                        <td style="padding: 8px;">${time}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; font-weight: bold;">📍 Location:</td>
                        <td style="padding: 8px;">${address}</td>
                    </tr>
                </table>
                
                ${type === 'in'
                ? '<p style="margin-top: 20px;">If this was not you, please contact HR immediately.</p>'
                : '<p style="margin-top: 20px;">Thank you for your contribution today!</p>'
            }
                <p style="margin-top: 30px; font-size: 14px; color: #999;">This is an automated message from the HR Attendance System.</p>
            </div>
        `;

        if (!clockOutTime) {
            // Validate required fields for clock-in
            const requiredClockInFields = {
                employeeId,
                clockInTime,
                clockInLatitude,
                clockInLongitude,
                clockInAddress,
                attendanceMarkDate,
                userEmail,
                Employee_Name
            };

            const missingFields = Object.entries(requiredClockInFields)
                .filter(([_, value]) => !value)
                .map(([key]) => key);

            if (missingFields.length > 0) {
                return next(new ApiError(400, "Missing required fields for clock-in", missingFields));
            }

            // Handle Clock-in
            const newLog = new Attendance({
                Employee_Id: employeeId,
                clockInTime,
                clockInLatitude,
                clockInLongitude,
                clockInAddress,
                attendanceMarkDate,
            });

            await newLog.save();

            // Send clock-in email
            await sendMail({
                to: userEmail,
                subject: '✅ Clock-In Confirmation',
                html: generateEmailTemplate('in', Employee_Name, attendanceMarkDate, formatTime(clockInTime), clockInAddress)
            });

            return res.status(201).json({ message: "Clock-in successful", log: newLog });
        } else {
            // Validate required fields for clock-out
            const requiredClockOutFields = {
                employeeId,
                clockOutTime,
                clockOutLatitude,
                clockOutLongitude,
                clockOutAddress,
                attendanceMarkDate
            };

            const missingFields = Object.entries(requiredClockOutFields)
                .filter(([_, value]) => !value)
                .map(([key]) => key);

            if (missingFields.length > 0) {
                return next(new ApiError(400, "Missing required fields for clock-out", missingFields));
            }

            // Handle Clock-out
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

            if (!updatedLog) {
                return next(new ApiError(404, "No active clock-in log found for this employee. Please clock in first."));
            }

            // Send clock-out email
            await sendMail({
                to: userEmail,
                subject: '✅ Clock-Out Confirmation',
                html: generateEmailTemplate('out', Employee_Name, attendanceMarkDate, formatTime(clockOutTime), clockOutAddress)
            });

            return res.status(200).json({ message: "Clock-out successful", log: updatedLog });
        }
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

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