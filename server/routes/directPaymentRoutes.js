import { Router } from "express";
import directPaymentRazorpay from "../controllers/directPaymentRazorpay.js";
import authenticate from "../middleware/authenticate.js";

const router = Router();  

router.get('/:id', authenticate, directPaymentRazorpay);

export default router;  
