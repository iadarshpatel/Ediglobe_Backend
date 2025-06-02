import { Router } from "express";
import authenticate from "../middleware/authenticate.js";
import {postAccessControlById, getAccessControlAll, deleteAccessControl, getAccessControlById} from "../controllers/accessControlById.js";

const router = Router();

router.post('/grantrole', authenticate, postAccessControlById);
router.get('/all', authenticate, getAccessControlAll);
router.get('/accessById/:id', authenticate,  getAccessControlById);
router.delete('/:Employee_Id/:role', authenticate, deleteAccessControl);

export default router;  