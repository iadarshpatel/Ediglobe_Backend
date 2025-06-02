import dotenv from "dotenv";
import moment from "moment/moment.js";
import studentPaymentDetails from "../models/StudentPaymentDetails.js";
import axios from "axios";
import { ApiError } from "../utils/ApiError.js";
import XLSX from "xlsx";
import fs from "fs";
import { v4 as uuidv4 } from 'uuid';
import { error } from "console";

dotenv.config();
function generateUniqueId() {
    const uuid = uuidv4().replace(/-/g, ''); 
    return uuid.substring(0, 8); 
}
const fetchPaymentById = async (paymentId) => {
    try {
        const response = await axios.get(`https://api.razorpay.com/v1/payments/${paymentId}`, {
            auth: {
                username: process.env.RAZORPAY_KEY_ID,
                password: process.env.RAZORPAY_KEY_SECRET,
            },
        });
        return response.data;
    } catch (error) {
        throw new ApiError(500, "Failed to fetch payment details from Razorpay");
    }
};
const paymentSearch = async (req, res, next) => {
    try {
        const { paymentId } = req.params;
        if (!paymentId) {
            return next(new ApiError(400, "Payment ID is required"));
        }
        const paymentDetails = await fetchPaymentById(paymentId);
        res.json(paymentDetails);
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};
const fetchPaymentsBatch = async (pageSize, startingAfter = null) => {
    try {
        const response = await axios.get('https://api.razorpay.com/v1/payments', {
            auth: {
                username: process.env.RAZORPAY_KEY_ID,
                password: process.env.RAZORPAY_KEY_SECRET,
            },
            params: {
                count: pageSize,
                ...(startingAfter && { starting_after: startingAfter }),
            },
        });
        return response.data;
    } catch (error) {
        throw new ApiError(500, "Failed to fetch payments batch from Razorpay");
    }
};
const paymentCount = async (req, res, next) => {
    try {
        const data = await fetchPaymentsBatch(100);

        if (!data.items) {
            return next(new ApiError(400, "Invalid response structure from Razorpay"));
        }

        const today = moment().format('DD-MM-YYYY');
        const capturedPayments = data.items.filter(payment => payment.captured);

        // Filter payments captured today
        const capturedTodayPayments = capturedPayments.filter(payment => {
            if (payment.captured) {
                const captureDate = moment(payment.created_at * 1000).format('DD-MM-YYYY');
                return captureDate === today;
            }
            return false;
        });

        // Get the count of payments captured today
        const countTodayPayments = capturedTodayPayments.length;

        // Define sales and post-sales amounts
        const salesAmounts = [1300, 1310, 1320, 1330, 3815, 4905, 4360, 6540];
        const postSalesAmounts = [4080, 2570, 3080, 3570, 4570, 1550];

        const salesCount = capturedTodayPayments.filter(payment =>
            salesAmounts.includes(payment.amount / 100)
        ).length

        const postSalesCount = capturedTodayPayments.filter(payment =>
            postSalesAmounts.includes(payment.amount / 100)
        ).length

        res.json({
            success: true,
            count: countTodayPayments,
            payments: capturedTodayPayments,
            salesCount: salesCount,
            // postSalesCount: postSalesCount
        });

    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};
const allPayments = async (req, res, next) => {
    try {
        const employeeId = req.params.id;

        if (!employeeId) {
            return next(new ApiError(400, "Employee ID is required"));
        }

        const response = await axios.get(process.env.ALL_PAYMENTS_API_URL);

        const allPayments = response.data;
        const employeePayments = allPayments.filter(payment => payment.Employee_Id === employeeId);

        const monthlyCount = employeePayments.reduce((acc, payment) => {
            const month = payment.Month;
            acc["All"] = (acc["All"] || 0) + 1;
            acc[month] = (acc[month] || 0) + 1;
            return acc;
        }, {});

        const totalMonths = Object.keys(monthlyCount);

        res.json({
            success: true,
            paymentCount: employeePayments.length,
            monthlyCount: monthlyCount,
            payments: employeePayments,
            totalMonths: totalMonths,
        });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
};
const addStudentPaymentDeatils = async (req, res, next) => {
    try {
        const { employeeDetails, paymentDetails, postPaymentDetails } = req.body;
        const { paymentId } = paymentDetails;

        if (!req.body || Object.keys(req.body).length === 0) {
            return next(new ApiError(400, "Request body cannot be empty"));
        }

        const existing = await studentPaymentDetails.findOne({ "paymentDetails.paymentId": paymentId });

        if (existing) {
            return next(new ApiError(409, "Payment already exists", [error.message]))
        }

        const amountPending = paymentDetails.amountPitched - paymentDetails.amountPaid;

        const newPayment = new studentPaymentDetails({
            employeeDetails,
            paymentDetails,
            postPaymentDetails: {
                ...postPaymentDetails,
                amountPending,
            },
            uniqueId: generateUniqueId(),
        });
        const savedData = await newPayment.save();
        res.status(201).json({
            success: true,
            message: "Payment saved successfully",
            studentPaymentData: savedData,
        });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));

    }
}
const checkFillStatusByPaymentId = async (req, res, next) => {
    try {
        const paymentId = req.params.id;
        if (!paymentId) {
            return next(new ApiError(400, "Payment ID is required"));
        }
        const checkPaymentFillDetails = await studentPaymentDetails.findOne({ "paymentDetails.paymentId": paymentId });
        if (!checkPaymentFillDetails) {
            return next(new ApiError(404, "Payment record not found"));
        }
        res.status(200).json({
            success: true,
            message: "Payment record found",
            studentPaymentData: checkPaymentFillDetails,
        });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
}
const updatepostSalesPaymentDetailsById = async (req, res, next) => {
    try {
        const paymentId = req.params.id;
        const { amountPitched, amountPaid, paymentStatus, Employee_Id } = req.body;

        if (!paymentId) {
            return next(new ApiError(400, "Payment ID is required"));
        }

        if (!amountPaid || !paymentStatus || !amountPitched || !Employee_Id) {
            return next(new ApiError(400, "Something is Missing"));
        }

        const updatedPayment = await studentPaymentDetails.findOneAndUpdate(
            { "paymentDetails.paymentId": paymentId, "employeeDetails.Employee_Id": Employee_Id, },
            {
                $set: {
                    "paymentDetails.amountPaid": amountPaid,
                    "postPaymentDetails.paymentStatus": paymentStatus,
                    "postPaymentDetails.amountPending": amountPitched - amountPaid,
                },
            }, { new: true }
        );

        if (!updatedPayment) {
            return next(new ApiError(404, "Payment record not found"));
        }
        res.status(200).json({
            success: true,
            message: "Payment updated successfully",
            updatedPayment,
        });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
}
const bulkPostSalesPaymentDetails = async (req, res, next) => {
    try {
        if (!req.file) {
            return next(new ApiError(400, "No file provided"));
        }

        const workbook = XLSX.readFile(req.file.path);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet, { 
            defval: null ,
            raw: false,
            dateNF: 'yyyy-mm-dd'
        });

        // Step to check for duplicate paymentIds in uploaded file
        const seen = new Set();
        const duplicatePaymentIds = [];

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const paymentId = row.paymentId;

            if (!paymentId) continue; // skip if no paymentId

            if (seen.has(paymentId)) {
                duplicatePaymentIds.push({ row: i + 2, paymentId }); // +2 because Excel rows start at 2
            } else {
                seen.add(paymentId);
            }
        }

        if (duplicatePaymentIds.length > 0) {
            const errorMessages = duplicatePaymentIds.map((dup, index) =>
                `${index + 1}. Row ${dup.row} (Payment ID: ${dup.paymentId}) is duplicated in the uploaded file`
            );
            fs.unlinkSync(req.file.path);
            return next(new ApiError(400, `Duplicate Payment IDs in uploaded file:\n${errorMessages.join("\n")}`));
        }

        const allowedHeaders = ["paymentId", "amountPaid", "paymentStatus"];

        const sheetHeaders = Object.keys(data[0] || {});
        const missingHeaders = allowedHeaders.filter(header => !sheetHeaders.includes(header));
        const extraHeaders = sheetHeaders.filter(header => !allowedHeaders.includes(header));

        if (missingHeaders.length > 0 || extraHeaders.length > 0) {
            fs.unlinkSync(req.file.path);
            return next(new ApiError(400,
                `Missing Headers: ${missingHeaders.join(", ") || "None"} | 
                Extra Headers: ${extraHeaders.join(", ") || "None"}`));
        }

        const updatedRecords = [];
        const mismatchedPaymentIds = [];

        for (let row of data) {
            const { paymentId, amountPaid, paymentStatus } = row;

            if (!paymentId || amountPaid == null || !paymentStatus) {
                return next(
                    new ApiError(400, `Missing required field(s) in row: ${JSON.stringify(row)}`)
                );
            }

            const existingPaymentId = await studentPaymentDetails.findOne({ "paymentDetails.paymentId": paymentId });

            if (!existingPaymentId) {
                mismatchedPaymentIds.push(paymentId);
            }
        }

        if (mismatchedPaymentIds.length > 0) {
            fs.unlinkSync(req.file.path);
            return next(new ApiError(400, `Payment IDs were not found in the database: ${mismatchedPaymentIds.join(", ")}`));
        }

        for (let row of data) {
            const { paymentId, amountPaid, paymentStatus } = row;
            const existingPaymentId = await studentPaymentDetails.findOne({ "paymentDetails.paymentId": paymentId });
            const amountPitched = existingPaymentId.paymentDetails.amountPitched;
            const amountPending = amountPitched - amountPaid;

            const updated = await studentPaymentDetails.findOneAndUpdate(
                { "paymentDetails.paymentId": paymentId },
                {
                    $set: {
                        "paymentDetails.amountPaid": amountPaid,
                        "postPaymentDetails.amountPending": amountPending,
                        "postPaymentDetails.paymentStatus": paymentStatus,
                    },
                },
                { new: true }
            );
            updatedRecords.push(updated);
        }

        fs.unlinkSync(req.file.path);

        res.status(200).json({
            success: true,
            updatedCount: updatedRecords.length,
            message: `${updatedRecords.length} Bulk update completed`
        });
    } catch (error) {
        return next(new ApiError(500, "Bulk update failed", [error.message]));
    }
};

const bulkStudentPaymentDeatils = async (req, res, next) => {
    try {
        if (!req.file) {
            return next(new ApiError(400, "No file provided"));
        }

        const workbook = XLSX.readFile(req.file.path);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet, { 
            defval: null ,
            raw: false,
            dateNF: 'yyyy-mm-dd'
        });

        // Step to check for duplicate paymentIds in uploaded file
        const seen = new Set();
        const duplicatePaymentIds = [];

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const paymentId = row.paymentId;

            if (!paymentId) continue; // skip if no paymentId

            if (seen.has(paymentId)) {
                duplicatePaymentIds.push({ row: i + 2, paymentId }); // +2 because Excel rows start at 2
            } else {
                seen.add(paymentId);
            }
        }

        if (duplicatePaymentIds.length > 0) {
            const errorMessages = duplicatePaymentIds.map((dup, index) =>
                `${index + 1}. Row ${dup.row} (Payment ID: ${dup.paymentId}) is duplicated in the uploaded file`
            );
            fs.unlinkSync(req.file.path);
            return next(new ApiError(400, `Duplicate Payment IDs in uploaded file:\n${errorMessages.join("\n")}`));
        }

        const allowedHeaders = [
            "Employee_Id", "Employee_Name", "studentName", "studentEmail",
            "studentPhone", "studentWhatsAppNumber", "paymentId", "amountPitched",
            "amountPaid", "domainOpted", "paymentDate", "lastDate"
        ];

        const sheetHeaders = Object.keys(data[0] || {});
        const missingHeaders = allowedHeaders.filter(header => !sheetHeaders.includes(header));
        const extraHeaders = sheetHeaders.filter(header => !allowedHeaders.includes(header));

        if (missingHeaders.length > 0 || extraHeaders.length > 0) {
            fs.unlinkSync(req.file.path);
            return next(new ApiError(400,
                `Missing Headers: ${missingHeaders.join(", ") || "None"} | 
                Extra Headers: ${extraHeaders.join(", ") || "None"}`));
        }

        const insertedRecords = [];
        const alreadyExistRecords = [];
        const failedRecords = [];


        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const rowNum = i + 2;

            // Skip fully empty rows
            if (Object.values(row).every(val => val === null || val === "")) continue;

            const {
                Employee_Id,
                Employee_Name,
                studentName,
                studentEmail,
                studentPhone,
                studentWhatsAppNumber,
                paymentId,
                amountPitched,
                amountPaid,
                domainOpted,
                paymentDate,
                lastDate,
            } = row;

            if (
                !paymentId || !amountPitched || amountPaid == null ||
                !studentName || !studentEmail || !studentPhone || !studentWhatsAppNumber ||
                !Employee_Id || !Employee_Name || !domainOpted || !paymentDate || !lastDate
            ) {
                failedRecords.push({ row: rowNum, paymentId, message: "Missing required fields" });
                continue;
            }

            const existing = await studentPaymentDetails.findOne({
                "paymentDetails.paymentId": paymentId,
                "employeeDetails.Employee_Id": Employee_Id
            });

            if (existing) {
                alreadyExistRecords.push(paymentId);
                continue;
            }

            try {
                const newRecord = await studentPaymentDetails.create({
                    employeeDetails: { Employee_Id, Employee_Name },
                    paymentDetails: {
                        studentName,
                        studentEmail,
                        studentPhone,
                        studentWhatsAppNumber,
                        paymentId,
                        amountPitched,
                        amountPaid,
                        domainOpted,
                        paymentDate
                    },
                    postPaymentDetails: {
                        amountPending: amountPitched - amountPaid,
                        lastDate,
                    },
                    uniqueId: generateUniqueId(),
                });
                insertedRecords.push(newRecord);
            } catch (insertErr) {
                failedRecords.push({ row: rowNum, paymentId, message: insertErr.message });
            }
        }

        if (failedRecords.length > 0) {
            fs.unlinkSync(req.file.path);
            const errorMessages = failedRecords.map((rec, index) =>
                `${index + 1}. Row ${rec.row}${rec.paymentId ? ` (Payment ID: ${rec.paymentId})` : ''}: ${rec.message}`
            );
            return next(new ApiError(400, `Missing required fields:\n${errorMessages.join("\n")}`));
        }

        if (alreadyExistRecords.length > 0) {
            fs.unlinkSync(req.file.path);
            return next(new ApiError(400, `PaymentId already exists for: ${alreadyExistRecords.join(", ")}`));
        }

        fs.unlinkSync(req.file.path);

        res.status(200).json({
            success: true,
            message: `Updated total ${data.length} payments in Database`,
            insertedCount: insertedRecords.length,
        });

    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        return next(new ApiError(500, "Bulk upload failed", [error.message]));
    }
};

export { allPayments, paymentSearch, paymentCount, addStudentPaymentDeatils, updatepostSalesPaymentDetailsById, checkFillStatusByPaymentId, bulkPostSalesPaymentDetails, bulkStudentPaymentDeatils };  