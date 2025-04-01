import { Router } from "express";
import authenticate from "../middleware/authenticate.js";
import {postNotification, getNotification, addEmployees, getAllNotification } from "../controllers/notification.js";

const router = Router();

router.post('/postNotification', authenticate, postNotification);
router.get('/getNotification', authenticate, getNotification);
router.get('/allNotifications', authenticate, getAllNotification);
router.post('/addEmployees', authenticate, addEmployees);

export default router;