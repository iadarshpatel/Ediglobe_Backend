import dotenv from "dotenv";
import moment from "moment/moment.js";
import studentPaymentDetails from "../models/StudentPaymentDetails.js";
import axios from "axios";
import { ApiError } from "../utils/ApiError.js";
import XLSX from "xlsx";
import fs from "fs";
import { v4 as uuidv4 } from 'uuid';

dotenv.config();
function generateUniqueId() {
    const uuid = uuidv4().replace(/-/g, ''); // Remove hyphens from the UUID
    return uuid.substring(0, 8); // Take the first 8 characters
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
        const amountPending = paymentDetails.amountPitched - paymentDetails.amountPaid;

        const newPayment = new studentPaymentDetails({
            employeeDetails, paymentDetails,
            postPaymentDetails: {
                ...postPaymentDetails,
                amountPending,
            },
            uniqueId: generateUniqueId(),
        });
        const savedData = await newPayment.save();
        res.status(201).json({
            studentPaymentData: savedData,
        });
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
}

const updateStudentPaymentByPaymentId = async (req, res, next) => {
    try {
        const { paymentId, amountPitched, amountPaid, paymentStatus } = req.body;

        if (!amountPaid || !paymentStatus) {
            return next(new ApiError(400, "Something is Missing"));
        }

        const updatedPayment = await studentPaymentDetails.findOneAndUpdate(
            { "paymentDetails.paymentId": paymentId },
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
      const data = XLSX.utils.sheet_to_json(sheet);
  
      const updatedRecords = [];
      const mismatchedPaymentIds = [];  // To track unmatched paymentIds
  
      for (let row of data) {
        const { paymentId, amountPaid, paymentStatus } = row;
  
        if (!paymentId || amountPaid == null || !paymentStatus) {
          return next(
            new ApiError(
              400,
              `Missing required field(s) in row: ${JSON.stringify(row)}`
            )
          );
        }
  
        const record = await studentPaymentDetails.findOne({
          "paymentDetails.paymentId": paymentId,
        });
  
        if (!record) {
          mismatchedPaymentIds.push(paymentId);
          continue;
        }
  
        const amountPitched = record.paymentDetails.amountPitched;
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
  
      if (mismatchedPaymentIds.length > 0) {
        return next(new ApiError(404, `PaymentId mismatch for: ${mismatchedPaymentIds.join(", ")}`));
      }
  
      res.status(200).json({
        message: "Bulk update completed",
        updatedCount: updatedRecords.length,
      });
    } catch (error) {
      return next(new ApiError(500, "Bulk update failed", [error.message]));
    }
};  

const bulkStudentPaymentDeatils = async (req, res, next) => {
    try {
        
    } catch (error) {
        return next(new ApiError(500, "Internal Server Error", [error.message]));
    }
}


export { allPayments, paymentSearch, paymentCount, addStudentPaymentDeatils, updateStudentPaymentByPaymentId, bulkPostSalesPaymentDetails, bulkStudentPaymentDeatils };  