
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const videoDirectory = path.join(__dirname, "../uploads/movies");

if (!fs.existsSync(videoDirectory)) {
  fs.mkdirSync(videoDirectory, { recursive: true });
}

const allowedTypes = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, videoDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName =
      Date.now() + "-" + Math.round(Math.random() * 1e9) + extension;

    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const expectedExtension = allowedTypes[file.mimetype];

  if (!expectedExtension || extension !== expectedExtension) {
    return cb(
      new Error("Only valid MP4, WebM and MOV video files are allowed.")
    );
  }

  cb(null, true);
};

const uploadMovieVideo = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024 * 1024,
  },
});

module.exports = uploadMovieVideo;
