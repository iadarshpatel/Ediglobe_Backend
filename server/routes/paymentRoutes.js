import { Router } from "express";
import { allPayments, paymentSearch, paymentCount, addStudentPaymentDeatils, updatepostSalesPaymentDetailsById, checkFillStatusByPaymentId, bulkPostSalesPaymentDetails, bulkStudentPaymentDeatils } from "../controllers/allPayments.js";
import authenticate from "../middleware/authenticate.js";
import { upload } from "../middleware/uploadFile.js";

const router = Router();

router.get('/allpayments/:id', authenticate, allPayments);
router.get('/searchpayment/:paymentId', authenticate, paymentSearch);
router.get('/count', authenticate, paymentCount)
router.put("/updatePayment/:id", authenticate, updatepostSalesPaymentDetailsById);
router.get("/checkPaymentStatusById/:id", authenticate, checkFillStatusByPaymentId);
router.post('/addpayment', authenticate, addStudentPaymentDeatils);
router.post("/bulkUploadPostSales", upload.single("file"), bulkPostSalesPaymentDetails);
router.post("/bulkUploadStudentPayments", upload.single("file"), bulkStudentPaymentDeatils);

export default router;  
