import { Router } from "express";
import {employeeFetch, employeeFetchId, employeeAuth, addEmployees} from "../controllers/employeeDetails.js";
import authenticate from "../middleware/authenticate.js";

const router = Router();  

// Public route (no authentication required)
router.post('/auth/login', employeeAuth);

// Protected routes (authentication required)
router.get('/employees/:id', authenticate, employeeFetchId);  
router.get('/allemployees', authenticate, employeeFetch); 
router.post('/addEmployees', authenticate, addEmployees); 

export default router;
