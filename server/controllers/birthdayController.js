import Employee from '../models/EmployeeAuthModel.js';
import { ApiError } from '../utils/ApiError.js';

const getTodaysBirthdays = async (req, res, next) => {
  try {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');

    const employees = await Employee.find();

    const todayBirthdays = employees.filter(emp => {
      if (!emp.DOB) return false;
      const [empDay, empMonth] = emp.DOB.split('-');
      return empDay === day && empMonth === month;
    });

    res.status(200).json(todayBirthdays);
  } catch (error) {
    return next(new ApiError(500, "Server Error", [error.message]));
  }
};

export default getTodaysBirthdays;
