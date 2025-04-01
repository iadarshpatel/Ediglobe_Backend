import { Router } from "express";
import {dpsFormData, dpsFormDataByEmailId, dpsFormDataByEmployeeId} from "../controllers/dpsFormDetails.js";
import authenticate from "../middleware/authenticate.js";

const router = Router();  

router.post('/dpsFormData', authenticate, dpsFormData);
router.get('/dpsFormDataByEmailId/:id', authenticate, dpsFormDataByEmailId);
router.get('/dpsFormDataByEmployeeId/:id', authenticate, dpsFormDataByEmployeeId);

export default router;
