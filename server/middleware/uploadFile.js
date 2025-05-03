// middlewares/upload.middleware.js
import multer from "multer";
import path from "path";

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname);
  if (![".csv", ".xls", ".xlsx"].includes(ext)) {
    return cb(new Error("Only CSV, XLS, and XLSX files are allowed"), false);
  }
  cb(null, true);
};

export const upload = multer({ storage, fileFilter });
