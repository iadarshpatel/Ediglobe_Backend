import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import errorHandler from './middleware/errorHandler.js'
import runBirthdayJob from "./cron/birthdayJob.js";

const app = express()

app.use(express.json({ limit: "20kb" }))
app.use(express.urlencoded({ extended: true, limit: "20kb" }))
app.use(express.static("public"))
app.use(cookieParser())
app.use(cors())

// routes imports
import paymentRoutes from "./routes/paymentRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import employeesRoutes from "./routes/employeesRoutes.js";
import leadsRoutes from "./routes/leadsRoutes.js";
import dpsFormRoutes from "./routes/dpsFormRoutes.js";
import accessControlRoutes from "./routes/accessControlRoutes.js";
import directPaymentRoutes from "./routes/directPaymentRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import selfGenRoutes from "./routes/selfGenRoutes.js";
import birthdayRoutes from "./routes/birthdayRoutes.js";

// routes declaration
app.use('/api/v1/accessControl', accessControlRoutes);  
app.use('/api/v1/payment', paymentRoutes);  
app.use('/api/v1/attendance', attendanceRoutes)  
app.use('/api/v1/leads', leadsRoutes);  
app.use('/api/v1/employee', employeesRoutes);  
app.use('/api/v1/dpsForm', dpsFormRoutes); 
app.use('/api/v1/directPayment', directPaymentRoutes);  
app.use('/api/v1/notification', notificationRoutes);  
app.use('/api/v1/selfGenLeads', selfGenRoutes); 
app.use('/api/v1/birthdays', birthdayRoutes);    


app.use(errorHandler);


export { app };