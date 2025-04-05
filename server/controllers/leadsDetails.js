import axios from "axios";
import LeadList from "../models/Leads.js";
import dotenv from "dotenv";
import { ApiError } from "../utils/ApiError.js";

dotenv.config();

const fetchLeadsDetailsById = async (req, res, next) => {
    try {
        const employeeId = req.params.id;
        
        if (!employeeId) {
            return next(new ApiError(404, "Employee ID is required"));
        }

        const leads = await LeadList.find({ employee_id: employeeId })
            .sort({ updatedAt: 1 });

        if (!leads || leads.length === 0) {
            return res.status(200).json({
                success: true,
                message: `No leads found for Employee Id: ${employeeId}`,
                data: []
            })
        }
        res.status(200).json({
            success: true,
            data: leads
        });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

const updateLeadsDetails = async (req, res, next) => {
    try {
        const leadData = req.body;

        // Validate leadData
        if (!Array.isArray(leadData) || leadData.length === 0) {
            return next(new ApiError(404, "Lead data must be a non-empty array"));
        }

        if (!leadData.every(lead => lead.id)) {
            return next(new ApiError(404, "Each lead must have an id"));
        }

        // Map through the lead data and update
        const promises = leadData.map(async (lead) => {
            return LeadList.updateOne(
                { id: lead.id },
                { $set: lead },
                { upsert: true }
            );
        });

        // Wait for all updates to complete
        await Promise.all(promises);

        res.status(200).json({
            success: true,
            message: 'Leads inserted/updated successfully'
        });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

const getPGFL = async ( req, res, next) => {
    try {
        const response = await axios.get(process.env.PGFL_API_URL);
        
        if (!response.data) {
            return next(new ApiError(500, "Failed to fetch PGFL data"));
        }

        res.status(200).json({
            success: true,
            data: response.data
        });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

export { fetchLeadsDetailsById, updateLeadsDetails, getPGFL };