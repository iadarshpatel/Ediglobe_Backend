import { v2 as cloudinary } from "cloudinary"
import fs from "fs"
import ApiError from './ApiError.js'

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
})

const uploadOnCloudinary = async (localFilePath) => {
    try {
        if (!localFilePath) return null;

        const fileSize = fs.statSync(localFilePath).size;
        if (fileSize > 250 * 1024) {
            fs.unlinkSync(localFilePath); // Delete file if too large
            throw new ApiError(404, "File size exceeds 250KB")
        }
        const response = await cloudinary.uploader.upload(localFilePath, {
            resource_type: "image",
        })
        console.log(response);
        fs.unlinkSync(localFilePath)
        return response;

    } catch (error) {
        fs.unlinkSync(localFilePath)
        throw null;
    }
}

export { uploadOnCloudinary }