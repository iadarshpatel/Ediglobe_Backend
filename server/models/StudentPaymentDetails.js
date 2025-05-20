import mongoose from "mongoose";

const StudentPaymentDetails = new mongoose.Schema({
  employeeDetails: {
    Employee_Id: { type: String, required: true, },
    Employee_Name: { type: String, required: true, },
  },
  paymentDetails: {
    studentName: { type: String, required: true },
    studentEmail: { type: String, required: true },
    studentPhone: { type: Number, required: true },
    studentWhatsAppNumber: { type: Number },
    paymentId: { type: String, required: true, unique: true },
    amountPitched: { type: Number, required: true },
    amountPaid: { type: Number, required: true },
    domainOpted: { type: String, required: true },
    paymentDate: { type: Date, required: true },
  },
  postPaymentDetails: {
    amountPending: { type: Number },
    lastDate: { type: Date },
    paymentStatus: {
      type: String,
      required: true,
      enum: [
        "Paid", "Not Interested", "No Response", "Refund",
        "More Time Req.", "Wrong Pitch", "Partial Payment",
        "Spam", "College Issue", "Demo", "Will Update", "Other", "No Update"
      ],
      default: "No Update",
    },  
  },
  uniqueId: { type: String, required: true, unique: true, }
}, { timestamps: true });

const Payment = mongoose.model("StudentPaymentDetail", StudentPaymentDetails);

export default Payment;
