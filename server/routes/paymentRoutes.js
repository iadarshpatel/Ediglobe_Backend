import { Router } from "express";
import { allPayments, paymentSearch, paymentCount } from "../controllers/allPayments.js";
import authenticate from "../middleware/authenticate.js";

const router = Router();

router.get('/allpayments/:id', authenticate, allPayments);
router.get('/searchpayment/:paymentId', authenticate, paymentSearch);
router.get('/count', authenticate, paymentCount)

export default router;  
