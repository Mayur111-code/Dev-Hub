import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";

export default function uploadBufferToCloudinary(buffer, folder = "devhub") {
  return new Promise((resolve, reject) => {
    if (!buffer) return reject(new Error("No file buffer"));
    if (!isCloudinaryConfigured()) {
      const error = new Error("Image uploads are not configured");
      error.statusCode = 503;
      return reject(error);
    }

    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "auto" },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result?.secure_url || "");
      }
    );

    stream.end(buffer);
  });
}
