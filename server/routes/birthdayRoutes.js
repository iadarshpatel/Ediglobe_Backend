import { Router } from "express";
import getTodaysBirthdays from "../controllers/birthdayController.js";
import authenticate from "../middleware/authenticate.js";

const router = Router();  

router.get('/today', authenticate, getTodaysBirthdays);

export default router;