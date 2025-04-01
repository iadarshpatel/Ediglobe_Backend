import { Router } from "express";
import { getAllLeadsFromLP, updateLeadStatus} from "../controllers/allLeadsfromLP.js";
import authenticate from "../middleware/authenticate.js";

const router = Router();  

router.get('/leads/:id', authenticate, getAllLeadsFromLP);
router.post('/updateLeadStatus', authenticate, updateLeadStatus);

export default router;  
