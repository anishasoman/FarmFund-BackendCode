// const multer = require("multer");
// const path = require("path");

// const storage = multer.diskStorage({
//   destination: function (req, file, cb) {
//     cb(null, "./uploads");
//   },
//   filename: function (req, file, cb) {
//     const uniqueName =
//       Date.now() + "-" + Math.round(Math.random() * 1e9);
//     cb(null, `IMG-${file.originalname}`)
//   },
// });

// function fileFilter(req, file, cb) {
//   if (
//     file.mimetype == "image/png" ||
//     file.mimetype == "image/jpeg" ||
//     file.mimetype == "image/jpg" ||
//     file.mimetype.startsWith("video/")
//   ) {
//     cb(null, true);
//   } else {
//     cb(new Error("Only images and videos are allowed"), false);
//   }
// }

// const multerConfig = multer({
//   storage,
//   fileFilter,
//   // limits: {
//   //   fileSize: 50 * 1024 * 1024, // 50MB
//   // },
// });

// module.exports = multerConfig;
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    return {
      folder: "farmconnect",
      resource_type: "auto", // supports images + videos
      public_id: Date.now() + "-" + file.originalname,
    };
  },
});

const multerConfig = multer({ storage });

module.exports = multerConfig;