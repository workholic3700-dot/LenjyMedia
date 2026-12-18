
const express = require("express");
const fs = require("fs");
const path = require("path");

const pool = require("../config/db");
const requireAdmin = require("../middleware/adminAuth");
const uploadMovieVideo = require("../middleware/uploadMovieVideo");
const requireMovieAccess = require("../middleware/requireMovieAccess");

const router = express.Router();

const videoDirectory = path.resolve(__dirname, "../uploads/movies");

const contentTypes = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

// Safely resolve a video filename
function getVideoPath(videoKey) {
  if (
    !videoKey ||
    typeof videoKey !== "string" ||
    path.basename(videoKey) !== videoKey
  ) {
    return null;
  }

  const filePath = path.resolve(videoDirectory, videoKey);

  if (!filePath.startsWith(videoDirectory + path.sep)) {
    return null;
  }

  return filePath;
}

// ADMIN: Upload or replace a movie's video
router.post(
  "/:movieId/upload",
  requireAdmin,
  (req, res, next) => {
    uploadMovieVideo.single("video")(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.message || "Video upload failed.",
        });
      }

      next();
    });
  },
  async (req, res) => {
    const uploadedPath = req.file?.path;

    try {
      const movieId = Number(req.params.movieId);

      if (!Number.isInteger(movieId) || movieId <= 0) {
        if (uploadedPath && fs.existsSync(uploadedPath)) {
          fs.unlinkSync(uploadedPath);
        }

        return res.status(400).json({
          success: false,
          message: "Invalid movie ID.",
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a video file.",
        });
      }

      const movieResult = await pool.query(
        "SELECT id, video_key FROM movies WHERE id = $1",
        [movieId]
      );

      if (movieResult.rows.length === 0) {
        if (fs.existsSync(uploadedPath)) {
          fs.unlinkSync(uploadedPath);
        }

        return res.status(404).json({
          success: false,
          message: "Movie not found.",
        });
      }

      const oldVideoKey = movieResult.rows[0].video_key;

      await pool.query(
        `UPDATE movies
         SET video_key = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [req.file.filename, movieId]
      );

      // Remove the previous video after the database update succeeds
      if (oldVideoKey && oldVideoKey !== req.file.filename) {
        const oldPath = getVideoPath(oldVideoKey);

        if (oldPath && fs.existsSync(oldPath)) {
          fs.unlink(oldPath, (error) => {
            if (error) {
              console.error("Old video cleanup error:", error);
            }
          });
        }
      }

      res.status(200).json({
        success: true,
        message: "Movie video uploaded successfully!",
        movieId,
        videoUploaded: true,
      });
    } catch (error) {
      if (uploadedPath && fs.existsSync(uploadedPath)) {
        fs.unlink(uploadedPath, () => {});
      }

      console.error("Video upload error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to save movie video.",
      });
    }
  }
);

// CUSTOMER: Stream an authorized movie
router.get(
  "/:movieId/stream",
  requireMovieAccess,
  async (req, res) => {
    try {
      const movie = req.movie;

      const filePath = getVideoPath(movie.video_key);

      if (!filePath || !fs.existsSync(filePath)) {
        return res.status(404).json({
          success: false,
          message: "Movie video is not available.",
        });
      }

      const stats = fs.statSync(filePath);

      if (!stats.isFile() || stats.size === 0) {
        return res.status(404).json({
          success: false,
          message: "Movie video is empty or unavailable.",
        });
      }

      const fileSize = stats.size;
      const extension = path.extname(filePath).toLowerCase();
      const contentType = contentTypes[extension];

      if (!contentType) {
        return res.status(415).json({
          success: false,
          message: "Unsupported video format.",
        });
      }

      res.setHeader("Content-Type", contentType);
      res.setHeader("Accept-Ranges", "bytes");
      res.setHeader("Cache-Control", "private, no-store");

      const range = req.headers.range;

      // Full video response when no range is requested
      if (!range) {
        res.setHeader("Content-Length", fileSize);

        const stream = fs.createReadStream(filePath);

        stream.on("error", (error) => {
          console.error("Video streaming error:", error);
          res.destroy(error);
        });

        return stream.pipe(res);
      }

      // Validate the requested byte range
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);

      if (!match || (!match[1] && !match[2])) {
        res.setHeader("Content-Range", `bytes */${fileSize}`);
        return res.status(416).end();
      }

      let start;
      let end;

      // Suffix range, e.g. bytes=-500
      if (!match[1]) {
        const suffixLength = Number(match[2]);

        if (
          !Number.isSafeInteger(suffixLength) ||
          suffixLength <= 0
        ) {
          res.setHeader("Content-Range", `bytes */${fileSize}`);
          return res.status(416).end();
        }

        start = Math.max(fileSize - suffixLength, 0);
        end = fileSize - 1;
      } else {
        start = Number(match[1]);
        end = match[2] ? Number(match[2]) : fileSize - 1;
      }

      // Reject invalid ranges
      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < 0 ||
        start >= fileSize ||
        end < start
      ) {
        res.setHeader("Content-Range", `bytes */${fileSize}`);
        return res.status(416).end();
      }

      end = Math.min(end, fileSize - 1);

      res.status(206);

      res.setHeader(
        "Content-Range",
        `bytes ${start}-${end}/${fileSize}`
      );

      res.setHeader("Content-Length", end - start + 1);

      const stream = fs.createReadStream(filePath, {
        start,
        end,
      });

      stream.on("error", (error) => {
        console.error("Video streaming error:", error);

        if (!res.headersSent) {
          res.status(500).end();
        } else {
          res.destroy(error);
        }
      });

      // Stop reading the file if the client disconnects
      res.on("close", () => {
        if (!res.writableEnded) {
          stream.destroy();
        }
      });

      stream.pipe(res);
    } catch (error) {
      console.error("Video streaming error:", error);

      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          message: "Unable to stream this movie.",
        });
      } else {
        res.destroy(error);
      }
    }
  }
);

// CUSTOMER: HEAD request for authorized video metadata
router.head(
  "/:movieId/stream",
  requireMovieAccess,
  async (req, res) => {
    try {
      const filePath = getVideoPath(req.movie.video_key);

      if (!filePath || !fs.existsSync(filePath)) {
        return res.status(404).end();
      }

      const stats = fs.statSync(filePath);
      const extension = path.extname(filePath).toLowerCase();
      const contentType = contentTypes[extension];

      if (!stats.isFile() || !contentType) {
        return res.status(404).end();
      }

      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Length", stats.size);
      res.setHeader("Accept-Ranges", "bytes");
      res.setHeader("Cache-Control", "private, no-store");

      return res.status(200).end();
    } catch (error) {
      console.error("Video HEAD request error:", error);
      return res.status(500).end();
    }
  }
);

module.exports = router;
