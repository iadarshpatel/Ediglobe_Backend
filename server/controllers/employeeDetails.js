import EmployeeAuthModel from "../models/EmployeeAuthModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ApiError } from "../utils/ApiError.js";

const employeeFetchId = async (req, res) => {
    const employeeId = req.params.id;
    try {
        const employeeDetail = await EmployeeAuthModel.findOne({ Employee_Id: employeeId }).select("-Password");
        if (!employeeDetail) {
            return res.status(404).json({ message: 'employeeDetail not found' });
        }
        res.json(employeeDetail);
        console.log('Successfully fetched employeeDetail');

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
}

const employeeFetch = async (req, res) => {
    try {
        const employee = await EmployeeAuthModel.find().select('-Password');
        res.json(employee);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
}

const employeeAuth = async (req, res) => {
    const { employeeCode, password } = req.body;
    if (!employeeCode || !password) {
        return res.status(400).json({ error: 'Employee Code and Password are required' });
    }
    try {
        // Find the employee in the database
        const employee = await EmployeeAuthModel.findOne({ Employee_Id: employeeCode });
        if (!employee) {
            return res.status(401).json({ error: 'Invalid Employee Code or Password' });
        }

        // Check if the password needs hashing
        if (!employee.Password.startsWith('$2b$')) {
            const hashedPassword = await bcrypt.hash(employee.Password, 10);
            employee.Password = hashedPassword;
            await employee.save();
        }

        // Compare provided password with hashed password
        const isMatch = await bcrypt.compare(password, employee.Password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid Employee Code or Password' });
        }

        // Generate JWT token
        const token = jwt.sign(
            { id: employee._id, employeeCode: employee.Employee_Id },
            process.env.JWT_SECRET_KEY,
            // {expiresIn: '6h'}
        );

        res.status(200).json({
            message: 'Login successful',
            Employee_Name: employee.Employee_Name,
            Role: employee.Role,
            token,
        });

    } catch (err) {
        console.error('Error during login:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const addEmployees = async (req, res) => {
    try {
        // Check the current document count in the collection
        const count = await EmployeeAuthModel.countDocuments();
        if (count >= 5) {
            console.log("Document limit reached. No further entries allowed.");
            return res.status(400).json({ error: "Document limit reached. No further entries allowed." });
        }

        const { Employee_Id, Employee_Name, Password, DOB, Designation, DOJ, Personal_Email, Office_Email, Phone, Profile_img } = req.body;
        if (
            [Employee_Id, Employee_Name, Password, DOB, Designation, DOJ, Personal_Email, Office_Email, Phone, Profile_img]
                .some((field) => field?.trim() === "")
        ) {
            return res.status(400).json({error: "All fields are required"})
            // throw new ApiError(400, "All fields are required.");
        }

        res.status(201).json({ message: "Employee added successfully.", employee: newEmployee });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


export { employeeFetch, employeeFetchId, employeeAuth, addEmployees }