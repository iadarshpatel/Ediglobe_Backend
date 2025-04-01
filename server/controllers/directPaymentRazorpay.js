import axios from "axios";
import dotenv from "dotenv";
import { ApiError } from "../utils/ApiError.js";

dotenv.config();

const directPaymentRazorpay = async (req, res, next) => {
    try {
        const { id: employeeId } = req.params;

        if (!employeeId) {
            return next(new ApiError(400, "Employee ID is required"));
        }
        
        // Fetch data from the Razorpay API
        const response = await axios.get(process.env.DIRECT_PAYMENT_FROM_RAZORPAY_API_URL);
        
        if (!response.data) {
            return next(new ApiError(500, "Failed to fetch data from Razorpay"));
        }

        const records = response.data;
        const filteredRecords = records.filter(record => 
            record.notes?.employee_id === employeeId || 
            record.notes?.referral_code === employeeId || 
            record.notes?.referral_slot === employeeId || 
            record.notes?.refferal_code === employeeId
        );

        if (filteredRecords.length === 0) {
            return next(new ApiError(404, `No records found for Employee_Id: ${employeeId}`));
        }

        res.status(200).json({
            success: true,
            count: filteredRecords.length,
            records: filteredRecords
        });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

export default directPaymentRazorpay;
