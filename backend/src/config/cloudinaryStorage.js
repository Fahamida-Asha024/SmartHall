
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "./cloudinary.js";

const profileStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "smarthall/avatars",
    resource_type: "image",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    public_id: (req, file) =>
      `user-${req.user.id}-${Date.now()}`,
  },
});

const complaintStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "smarthall/complaints",
    resource_type: "image",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    public_id: (req, file) =>
      `complaint-${req.user.id}-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
  },
});

export { profileStorage, complaintStorage };
