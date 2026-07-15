const express = require("express");
const db = require("../utils/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// GET /api/videos - list all videos (with per-user progress + bookmark count if logged in)
router.get("/", (req, res) => {
  const videos = db.get("videos").value();
  res.json(videos);
});

// GET /api/videos/:id - single video details
router.get("/:id", (req, res) => {
  const video = db.get("videos").find({ id: req.params.id }).value();
  if (!video) return res.status(404).json({ message: "Video not found." });
  res.json(video);
});

// GET /api/videos/meta/continue-watching - videos the current user has partially
// watched, most recent first (bonus feature)
router.get("/meta/continue-watching", requireAuth, (req, res) => {
  const progress = db
    .get("progress")
    .filter({ userId: req.user.id })
    .sortBy("updatedAt")
    .value()
    .reverse();

  const videos = db.get("videos").value();
  const combined = progress
    .map((p) => {
      const video = videos.find((v) => v.id === p.videoId);
      if (!video) return null;
      return { ...video, currentTime: p.currentTime, updatedAt: p.updatedAt };
    })
    .filter(Boolean);

  res.json(combined);
});

module.exports = router;
