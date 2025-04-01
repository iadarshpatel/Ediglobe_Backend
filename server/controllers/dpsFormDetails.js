import DpsFormModel from '../models/DpsFormModel.js';
import { ApiError } from '../utils/ApiError.js';

const dpsFormDataByEmployeeId = async (req, res, next) => {
    try {
        const employeeId = req.params.id;
        if (!employeeId) {
            return next(new ApiError(400, "Employee_Id is required"));
        }
        const leads = await DpsFormModel.find({ Employee_Id: employeeId })
            .sort({ updatedAt: 1 });
        res.json(leads);
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
}

const dpsFormDataByEmailId = async (req, res, next) => {
    try {
        const studentEmail = req.params.id;
        if (!studentEmail) {
            return next(new ApiError(400, "Student Email is required"));
        }
        const response = await DpsFormModel.find({ studentPersonalEmail: studentEmail })
            .sort({ updatedAt: 1 });
        res.json(response);
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
}

const dpsFormData = async (req, res, next) => {
    try {
        const newDpsForm = new DpsFormModel(req.body);
        const savedData = await newDpsForm.save();
        res.status(201).json({ message: "Data saved successfully", data: savedData });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

export { dpsFormData, dpsFormDataByEmailId, dpsFormDataByEmployeeId };