const express = require("express");
const db = require("../utils/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

// GET /api/progress/:videoId - last known playback position for this user+video
router.get("/:videoId", (req, res) => {
  const entry = db
    .get("progress")
    .find({ userId: req.user.id, videoId: req.params.videoId })
    .value();
  res.json(entry || { videoId: req.params.videoId, currentTime: 0 });
});

// PUT /api/progress/:videoId - upsert playback position { currentTime, duration }
router.put("/:videoId", (req, res) => {
  const { currentTime, duration } = req.body;
  if (typeof currentTime !== "number" || currentTime < 0) {
    return res.status(400).json({ message: "currentTime must be a non-negative number." });
  }

  const existing = db
    .get("progress")
    .find({ userId: req.user.id, videoId: req.params.videoId })
    .value();

  const payload = {
    userId: req.user.id,
    videoId: req.params.videoId,
    currentTime,
    duration: duration || (existing && existing.duration) || 0,
    updatedAt: new Date().toISOString()
  };

  if (existing) {
    db.get("progress")
      .find({ userId: req.user.id, videoId: req.params.videoId })
      .assign(payload)
      .write();
  } else {
    db.get("progress").push(payload).write();
  }

  res.json(payload);
});

module.exports = router;
