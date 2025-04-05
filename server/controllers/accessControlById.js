import AccessControl from "../models/AccessControl.js";
import EmployeeAuthModel from "../models/EmployeeAuthModel.js";
import { ApiError } from "../utils/ApiError.js";

const postAccessControlById = async (req, res, next) => {
    try {
        const { Employee_Id, role } = req.body;
        if (!Employee_Id || !role) {
            return next(new ApiError(400, "Employee_Id and role are required"));
        }

        // Step 1: Add Employee_Id to the AccessControl collection
        const updatedAccessControl = await AccessControl.findOneAndUpdate(
            { role },
            { $addToSet: { employeeIds: Employee_Id } }, // Ensures no duplicate entries
            { new: true, upsert: true }
        );

        // Step 2: Update the EmployeeAuthModel  to include the role in "Roles" array
        const employeeId = await EmployeeAuthModel.findOne({ Employee_Id });

        if (employeeId) {
            const updatedRoles = new Set(employeeId.Role || ["Employee"]); 
            updatedRoles.add(role); // Add the new role dynamically

            await EmployeeAuthModel.updateOne(
                { Employee_Id },
                { $set: { Role: Array.from(updatedRoles) } }
            );
        }
        res.status(200).json({
             message: "Role updated successfully", 
             updatedAccessControl });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

const getAccessControlAll = async (req, res, next) => {
    try {
        const response = await AccessControl.find();
        res.status(200).json(response);
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

const deleteAccessControl = async (req, res, next) => {
    try {
        const { Employee_Id, role } = req.params;

        // Step 1: Remove Employee_Id from the AccessControl (Test2) collection
        const updatedAccessControl = await AccessControl.findOneAndUpdate(
            { role },
            { $pull: { employeeIds: Employee_Id } }, // Remove the employee from the role
            { new: true } // Return the updated document
        );

        if (!updatedAccessControl) {
            return next(new ApiError(400, "Access control not found or role mismatch"))
        }

        // Step 2: Remove the role from EmployeeAuthModel (Test1)
        const employee = await EmployeeAuthModel.findOne({ Employee_Id });

        if (employee) {
            let updatedRoles = employee.Role || ["Employee"]; // Default to ["Employee"] if undefined
            updatedRoles = updatedRoles.filter(r => r !== role); // Remove the specific role

            // Ensure "Employee" role is always present
            if (updatedRoles.length === 0) {
                updatedRoles = ["Employee"];
            }

            await EmployeeAuthModel.updateOne(
                { Employee_Id },
                { $set: { Role: updatedRoles } }
            );
        }

        res.status(200).json({
            message: "Employee role removed successfully",
            data: updatedAccessControl
        });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

const getAccessControlById = async (req, res, next) => {
    try {
        const Employee_Id = req.params.id;
        const accessControlRecords = await EmployeeAuthModel.find({ Employee_Id: Employee_Id });
        
        // Extract roles from the found records
        const roles = accessControlRecords.map(record => record.Role).flat();
        
        res.status(200).json({ Employee_Id, roles });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};


export { postAccessControlById, getAccessControlAll, deleteAccessControl, getAccessControlById };
