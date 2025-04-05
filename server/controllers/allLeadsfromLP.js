import LandingPageModel from "../models/LandingPageModel.js";
import { ApiError } from "../utils/ApiError.js";


const getAllLeadsFromLP = async (req, res, next) => {
    const employeeId = req.params.id;
    let { page = 1, limit = 20, searchQuery = "", dateQuery, stateQuery, experienceQuery, statusQuery } = req.query;

    try {
        if (!employeeId) {
            return next(new ApiError(400, "Employee ID is required"));
        }

        // Convert page & limit to integers
        page = parseInt(page);
        limit = parseInt(limit);

        // **Construct MongoDB Query**
        let matchQuery = { Employee_Id: employeeId };

        // **Apply Filters**
        if (dateQuery) matchQuery.date = { $regex: new RegExp(dateQuery, "i") };
        if (stateQuery) matchQuery.state = { $regex: new RegExp(stateQuery, "i") };
        if (experienceQuery) matchQuery.experience = { $regex: new RegExp(experienceQuery, "i") };
        if (statusQuery) matchQuery.status = { $regex: new RegExp(statusQuery, "i") };

        // **Apply Search Query**
        if (searchQuery.trim()) {
            const searchRegex = new RegExp(searchQuery, "i");
            matchQuery.$or = [
                { fullName: searchRegex },
                { email: searchRegex },
                { phone: searchRegex }
            ];
        }

        // **Aggregation Pipeline**
        const aggregatedLeads = await LandingPageModel.aggregate([
            { $match: matchQuery },  // Apply filters
            { $sort: { time: -1 } }, // Sort in descending order (latest first)
            {
                $group: {
                    _id: { Employee_Id: "$Employee_Id", email: "$email", phone: "$phone" },
                    latestLead: { $first: "$$ROOT" }, // Keep the latest entry per employee
                    repeatedCount: { $sum: 1 } // Count duplicates
                }
            },
            {
                $replaceRoot: { newRoot: { $mergeObjects: ["$latestLead", { repeatedCount: "$repeatedCount" }] } }
            },
            { $sort: { time: -1 } }, // Sort again after grouping to maintain order
            {
                $facet: {
                    metadata: [{ $count: "totalLeads" }],
                    data: [{ $skip: (page - 1) * limit }, { $limit: limit }]
                }
            }
        ]);


        // Extract metadata and data
        const totalLeads = aggregatedLeads[0].metadata[0]?.totalLeads || 0;
        const totalPages = Math.ceil(totalLeads / limit);
        const leads = aggregatedLeads[0].data;

        // **Extract Unique Values**
        const uniqueDates = await LandingPageModel.distinct("date", matchQuery);
        const uniqueStates = await LandingPageModel.distinct("state", matchQuery);
        const uniqueExperiences = await LandingPageModel.distinct("experience", matchQuery);
        const uniqueStatuses = await LandingPageModel.distinct("status", matchQuery);

        res.status(200).json({
            totalLeads,
            currentPage: page,
            perPage: limit,
            totalPages,
            uniqueDates,
            uniqueStates,
            uniqueExperiences,
            uniqueStatuses,
            leads,
        });

    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

const updateLeadStatus = async (req, res, next) => {
    try {
        const { leadId, status } = req.body;
        if (!leadId || !status) {
            return next(new ApiError(400, "Lead ID and Status are required"));
        }

        const updatedLead = await LandingPageModel.findByIdAndUpdate(
            leadId,
            { status },
            { new: true }
        );

        if (!updatedLead) {
            return next(new ApiError(400, "Lead not found"));
        }

        res.status(200).json({
            message: "Lead status updated successfully",
            updatedLead,
        });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

export { getAllLeadsFromLP, updateLeadStatus };
