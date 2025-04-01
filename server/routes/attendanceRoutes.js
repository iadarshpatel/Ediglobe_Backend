import { Router } from "express";
import { allrecords, attendanceDetailsByEmployeeId, punches, allAttendanceLogsFetchById,allAttendanceLogs } from "../controllers/attendanceDetails.js";
import authenticate from "../middleware/authenticate.js";

const router = Router();  

router.get('/allrecords', authenticate, allrecords);
router.get('/attendance/:employeeId', authenticate, attendanceDetailsByEmployeeId);
router.post('/punches', authenticate, punches);
router.get('/:id', authenticate, allAttendanceLogsFetchById);
router.get('/logs', authenticate, allAttendanceLogs)

export default router;  
