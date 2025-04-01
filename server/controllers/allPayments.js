import dotenv from "dotenv";
import moment from "moment/moment.js";
import axios from "axios";
import { ApiError } from "../utils/ApiError.js";

dotenv.config();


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
        return next(new ApiError(500, "Failed to fetch payment details from Razorpay"));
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
        return next(new ApiError(500, "Failed to fetch payments batch from Razorpay"));
    }
};

const paymentCount = async (req, res, next) => {
    try {
        const data = await fetchPaymentsBatch(100);

        if (!data.items) {
            return next(new ApiError(500, "Invalid response structure from Razorpay"));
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

export { allPayments, paymentSearch, paymentCount };  