import axios from "axios";
import dotenv from "dotenv";
import Attendance from "../models/AttendanceLogs.js";
import { ApiError } from "../utils/ApiError.js";
import { sendMail } from "../services/mailService.js";
import { formatTime } from "../utils/timeFormat.js";
import { generateEmailTemplate } from "../cron/attendanceTemplates.js";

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

        if (!clockOutTime) {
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

            const newLog = new Attendance({
                Employee_Id: employeeId,
                clockInTime,
                clockInLatitude,
                clockInLongitude,
                clockInAddress,
                attendanceMarkDate,
            });

            await newLog.save();

            await sendMail({
                to: userEmail,
                subject: '✅ Clock-In Confirmation',
                html: generateEmailTemplate('in', Employee_Name, attendanceMarkDate, formatTime(clockInTime), clockInAddress)
            });

            return res.status(201).json({ message: "Clock-in successful", log: newLog });

        } else {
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