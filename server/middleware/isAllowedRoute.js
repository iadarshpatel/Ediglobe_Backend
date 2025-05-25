import { ApiError } from '../utils/ApiError.js';

// Role hierarchy mapping
const ROLE_HIERARCHY = {
    'Super Admin': ['Super Admin'],
    'Admin': ['Admin'],
    'Sales': ['Sales']
};

const checkRole = (requiredRole) => {

    return (req, res, next) => {
        console.log(requiredRole);
        try {
            const { role } = req.user;
            if (!req.user) {
                return next(new ApiError(401, "User not authenticated"));
            }
            if (!Array.isArray(role)) {
                return next(new ApiError(403, "Invalid role format"));
            }
            const hasPermission = role.some(userRole =>
                ROLE_HIERARCHY[userRole]?.includes(requiredRole)
            );
            if (!hasPermission) {
                return next(new ApiError(403, `${requiredRole} access required`));
            }
            next();
        } catch (error) {
            return next(new ApiError(500, "Error checking permissions"));
        }
    };
};

// Export specific role check middlewares
export const isSuperAdmin = checkRole('Super Admin');
export const isAdmin = checkRole('Admin');
export const isSales = checkRole('Sales');