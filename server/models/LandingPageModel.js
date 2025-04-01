import mongoose from "mongoose";

const LandingPageSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true},
    phone: { type: String, required: true },
    educationalBackground: { type: String, required: true },
    collegeName: { type: String, required: true },
    state: { type: String, required: true },
    program: { type: String, required: true },
    experience: { type: String, required: true },
    date: { type: String, required: true },
    sourceURL: { type: String, required: true },
    time: { type: Date, required: true },
    Employee_Id: { type: String, required: true },
    repeatedCount: { type: Number },
    status: { type: String, default: "" },
}, { timestamps: true });

const LandingPageModel = mongoose.model('landingpagedata', LandingPageSchema);

export default LandingPageModel;