import { pipeline } from "node:stream";
import multer from "multer";
import cloudinary from "../config/cloudinary.js";

export function createImageStorage(uploader) {
  return {
    _handleFile(_req, file, callback) {
      let completed = false;
      function finish(error, image) {
        if (completed) {
          if (image?.public_id) {
            uploader.destroy(image.public_id).catch((cleanupError) => {
              console.error("Cloudinary upload cleanup failed:", cleanupError.message);
            });
          }
          return;
        }
        completed = true;
        if (error) return callback(error);
        callback(null, {
          path: image.secure_url,
          filename: image.public_id,
          size: image.bytes,
        });
      }

      try {
        const destination = uploader.upload_stream({
          folder: "oltenitaimobiliare",
          resource_type: "image",
          allowed_formats: ["jpg", "png", "jpeg", "webp"],
          transformation: [{ quality: "auto", fetch_format: "auto" }],
        }, finish);

        pipeline(file.stream, destination, (error) => {
          if (error && !completed) finish(error);
        });
      } catch (error) {
        finish(error);
      }
    },
    _removeFile(_req, file, callback) {
      uploader.destroy(file.filename, (error) => callback(error));
    },
  };
}

export default multer({
  storage: createImageStorage(cloudinary.uploader),
  limits: { fileSize: 10 * 1024 * 1024 },
});
