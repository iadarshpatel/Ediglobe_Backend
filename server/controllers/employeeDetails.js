import EmployeeAuthModel from "../models/EmployeeAuthModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ApiError } from "../utils/ApiError.js";
const employeeFetchId = async (req, res, next) => {
    const employeeId = req.params.id;
    try {
        const employeeDetail = await EmployeeAuthModel.findOne({ Employee_Id: employeeId }).select("-Password");
        if (!employeeDetail) {
            return next(new ApiError(404, "Employee not found"));
        }
        res.json(employeeDetail);
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
}

const employeeFetch = async (req, res, next) => {
    try {
        const employee = await EmployeeAuthModel.find().select('-Password');
        res.json(employee);
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
}

const employeeAuth = async (req, res, next) => {
    const { employeeCode, password } = req.body;
    if (!employeeCode || !password) {
        return next(new ApiError(400, "Employee Code and Password are required"));
    }
    try {
        const employee = await EmployeeAuthModel.findOne({ Employee_Id: employeeCode });
        if (!employee) {
            return next(new ApiError(401, "Invalid Employee Code or Password"));
        }

        if (!employee.Password.startsWith('$2b$')) {
            const hashedPassword = await bcrypt.hash(employee.Password, 10);
            employee.Password = hashedPassword;
            await employee.save();
        }

        const isMatch = await bcrypt.compare(password, employee.Password);
        if (!isMatch) {
            return next(new ApiError(401, "Password didn't match"));
        }

        const token = jwt.sign(
            {
                id: employee._id,
                employeeCode: employee.Employee_Id,
                role: employee.Role
            },
            process.env.JWT_SECRET_KEY,
            {
                // expiresIn: '6h',      
            }
        );

        res.status(200).json({
            message: 'Login successful',
            Employee_Name: employee.Employee_Name,
            Role: employee.Role,
            token,
        });

    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};

const employeeRegister = async (req, res, next) => {
    try {
        const { Employee_Id, Employee_Name, Password, DOB, Designation, DOJ, Personal_Email, Office_Email, Phone, Profile_img, Role } = req.body;
        if (
            [Employee_Id, Employee_Name, Password, DOB, Designation, DOJ, Personal_Email, Office_Email, Phone, Profile_img, Role]
                .some((field) => field?.trim() === "")
        ) {
            return next(new ApiError(404, "All fields are required."));
        }
        const existingEmployee = await EmployeeAuthModel.findOne({
            $or: [
                { Employee_Id },
                { Office_Email }
            ]
        });

        if (existingEmployee) {
            return next(new ApiError(400, "Employee already exists."));
        }

        const hashedPassword = await bcrypt.hash(Password, 10);

        const newEmployee = new EmployeeAuthModel({
            Employee_Id,
            Employee_Name,
            Password: hashedPassword,
            DOB,
            Designation,
            DOJ,
            Personal_Email,
            Office_Email,
            Phone,
            Profile_img: Profile_img || null,
            Role,
        });

        const generateToken = jwt.sign(
            {
                id: newEmployee._id,
                employeeCode: newEmployee.Employee_Id,
                role: newEmployee.Role
            },
            process.env.JWT_SECRET_KEY,
        );
        await newEmployee.save();
        res.status(201).json({ success: true, message: "Employee registered successfully.", newEmployee, generateToken });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};


export { employeeFetch, employeeFetchId, employeeAuth, employeeRegister }