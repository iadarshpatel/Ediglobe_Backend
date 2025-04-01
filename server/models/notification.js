import mongoose from "mongoose";

const announcementDetailsSchema = new mongoose.Schema({
  announcementTitle: { type: String, required: true },
  announcementDate: { type: String, required: true },
  announcementMessage: { type: String, required: true },
  announcementBy: { type: String, required: true },
}, {timestamps: true});

const announcementSchema = new mongoose.Schema({
  department: { type: String, required: true },
  employeeIds: { type: [String], required: true },
  announcementsDetails: { type: [announcementDetailsSchema], required: true },
});

const Announcement = mongoose.model('announcement', announcementSchema);

export default Announcement;
