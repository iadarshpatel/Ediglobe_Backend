import AttendanceLogs from "../models/AttendanceLogs.js";
import { ApiError } from "../utils/ApiError.js";

const attendanceLogsInsert = async (req, res, next) => {
    try {
        const { 
            employeeId, 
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

        // Validate required fields for clock-in
        if (!employeeId || !clockInTime || !attendanceMarkDate) {
            return next(new ApiError(400, "Employee ID, clock-in time, and attendance mark date are required"));
        }

        if (!clockOutTime) {
            // Clock-in logic
            const newLog = new AttendanceLogs({
                Employee_Id: employeeId,
                clockInTime,
                clockInLatitude,
                clockInLongitude,
                clockInAddress,
                attendanceMarkDate,
            });
            
            await newLog.save();
            return res.status(201).json({ 
                success: true,
                message: "Clock-in successful", 
                log: newLog 
            });
        } else {
            // Clock-out logic
            const updatedLog = await AttendanceLogs.findOneAndUpdate(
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

            return res.status(200).json({ 
                success: true,
                message: "Clock-out successful", 
                log: updatedLog 
            });
        }
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

export default attendanceLogsInsert;
