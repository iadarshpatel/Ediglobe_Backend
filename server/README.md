# Project Documentation

## 📂 Server Folder Structure

- **.DS_Store**
- **.env**
  ```
  //tech:q5OZIooB8UAdksL4@cluster0.t1dqeld.mongodb.net/payments?tls=true
  ```

- **app.js**
  ```
  // routes imports
  ```

- **Auth\AuthLogin.js**
  ```
  // Create a new router instance
  ```

- **config\Db.js**
  ```
  // Specify the database name as 'payments'
  ```

- **controllers\accessControlById.js**
  ```
  // Step 1: Add Employee_Id to the AccessControl collection
  ```

- **controllers\allLeadsfromLP.js**
  ```
  // Convert page & limit to integers
  ```

- **controllers\allPayments.js**
  ```
  // Filter payments for the specific employee ID
  ```

- **controllers\attendanceDetails.js**
  ```
  // Fetch attendance by Employee ID
  ```

- **controllers\attendanceLogsDetails.js**
  ```
  // Clock-out logic
  ```

- **controllers\attendanceLogsDetailsById.js**
  ```
  // Sorting by updatedAt in ascending order
  ```

- **controllers\directPaymentRazorpay.js**
  ```
  // Fetch data from the Razorpay API
  ```

- **controllers\dpsFormDetails.js**
- **controllers\employeeDetails.js**
  ```
  // Find the employee in the database
  ```

- **controllers\getPGFL.js**
- **controllers\leadsDetails.js**
  ```
  // Validate leadData
  ```

- **controllers\notification.js**
- **controllers\paymentCount.js**
  ```
  //api.razorpay.com/v1/payments/${paymentId}`, {
  ```

- **generateReadme.js**
  ```
  // Only scan files inside the "server" folder
  ```

- **index.js**
- **middleware\authenticate.js**
- **models\AccessControl.js**
- **models\AttendanceLogs.js**
- **models\DpsFormModel.js**
- **models\EmployeeAuthModel.js**
- **models\LandingPageModel.js**
- **models\Leads.js**
- **models\notification.js**
- **models\Users.js**
  ```
  // Create the model using the provided connection and specify the collection name
  ```

- **package-lock.json**
  ```
  //registry.npmjs.org/@hapi/hoek/-/hoek-9.3.0.tgz",
  ```

- **package.json**
- **README.md**
  ```
  //tech:q5OZIooB8UAdksL4@cluster0.t1dqeld.mongodb.net/payments?tls=true
  ```

- **routes\accessControlRoutes.js**
- **routes\attendanceFetchLogsRoutes.js**
- **routes\attendanceLogsRoutes.js**
- **routes\attendanceRoutes.js**
- **routes\directPaymentRoutes.js**
- **routes\dpsFormRoutes.js**
- **routes\employeesRoutes.js**
  ```
  // Public route (no authentication required)
  ```

- **routes\leadsDistributionRoutes.js**
- **routes\leadsRoutes.js**
- **routes\notificationRoutes.js**
- **routes\paymentCountRoutes.js**
- **routes\paymentRoutes.js**
- **routes\selfGenRoutes.js**
  ```
  // router.get('/lead/', authenticate, getLeadFromLP);
  ```

- **utils\ApiError.js**
- **utils\ApiResponse.js**
- **utils\cloudinary.js**
  ```
  // Delete file if too large
  ```

