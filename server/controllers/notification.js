import Notification from "../models/notification.js";
import { ApiError } from "../utils/ApiError.js";

const postNotification = async (req, res, next) => {
  try {
    const { department, announcementsDetails } = req.body;
    if (!department || !announcementsDetails) {
      return next(new ApiError(400, "Please fill in all fields"));
    }
    const updatedNotification = await Notification.findOneAndUpdate(
      { department },
      { $addToSet: { announcementsDetails: announcementsDetails } },
      { new: true }
    ).sort({ updatedAt: -1 });

    if (!updatedNotification) {
      return next(new ApiError(404, "Department not found"));
    }
    res.status(200).json({
      success: true,
      data: updatedNotification
    });
  } catch (error) {
    return next(new ApiError(500, "Internal Server Error", [error.message]));
  }
};

const getNotification = async (req, res, next) => {
  try {
    const { Employee_Id, Department } = req.query;
    if (!Employee_Id || !Department) {
      return next(new ApiError(400, "Employee ID and Department are required"));
    }

    const notification = await Notification.findOne({
      department: Department,
      employeeIds: Employee_Id,
    });

    if (!notification) {
      return next(new ApiError(404, "No matching notifications found"));
    }

    const announcements = notification.announcementsDetails;
    if (announcements.length === 0) {
      return next(new ApiError(404, "No announcements available"));
    }

    const lastAnnouncement = announcements[announcements.length - 1];
    return res.status(200).json({
      success: true,
      data: {
        title: lastAnnouncement.announcementTitle,
        message: lastAnnouncement.announcementMessage,
        date: lastAnnouncement.announcementDate,
        sentBy: lastAnnouncement.announcementBy
      }
    });
  } catch (error) {
    return next(new ApiError(500, "Internal Server Error", [error.message]));
  }
};

const addEmployeesToNotificationGroup = async (req, res, next) => {
  try {
    const { department, employeeIds } = req.body;
    if (!department || !employeeIds) {
      return next(new ApiError(400, "Please fill in all fields"));
    }
    const updatedNotification = await Notification.findOneAndUpdate(
      { department },
      { $addToSet: { employeeIds: employeeIds } },
      { new: true }
    ).sort({ updatedAt: -1 });

    if (!updatedNotification) {
      return next(new ApiError(404, "Department not found"));
    }
    res.status(200).json({
      success: true,
      data: updatedNotification
    });
  } catch (error) {
    return next(new ApiError(500, "Internal Server Error", [error.message]));
  }
}

const getAllNotification = async (req, res, next) => {
  try {
    const notifications = await Notification.find({}, "department announcementsDetails");

    res.status(200).json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    return next(new ApiError(500, "Internal Server Error", [error.message]));
  }
};



export { postNotification, getNotification, addEmployeesToNotificationGroup, getAllNotification };