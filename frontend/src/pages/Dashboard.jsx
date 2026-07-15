import { useEffect, useState } from "react";
import client from "../api/client";
import { useAuth } from "../context/AuthContext";
import VideoCard from "../components/VideoCard";
import "../styles/Dashboard.css";

export default function Dashboard() {
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [continueWatching, setContinueWatching] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const [videosRes, continueRes] = await Promise.all([
          client.get("/videos"),
          client.get("/videos/meta/continue-watching")
        ]);
        if (!cancelled) {
          setVideos(videosRes.data);
          setContinueWatching(continueRes.data);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const progressLookup = Object.fromEntries(
    continueWatching.map((v) => [
      v.id,
      v.duration ? Math.min(100, (v.currentTime / v.duration) * 100) : 0
    ])
  );

  return (
    <main className="dashboard container">
      <div className="dashboard-header">
        <span className="eyebrow">Hi {user?.name?.split(" ")[0]}</span>
        <h1>Pick up where learning left off</h1>
        <p>
          Browse recorded lectures, drop bookmarks on the moments you'll want to revisit, and
          jump straight back to them later.
        </p>
      </div>

      {!loading && continueWatching.length > 0 && (
        <section className="dashboard-section">
          <h2 className="dashboard-section-title">Continue watching</h2>
          <div className="continue-row">
            {continueWatching.map((video) => (
              <VideoCard key={video.id} video={video} progressPercent={progressLookup[video.id]} />
            ))}
          </div>
        </section>
      )}

      <section className="dashboard-section">
        <h2 className="dashboard-section-title">All lectures</h2>
        {loading ? (
          <p className="dashboard-empty">Loading videos…</p>
        ) : videos.length === 0 ? (
          <p className="dashboard-empty">No videos available yet.</p>
        ) : (
          <div className="video-grid">
            {videos.map((video) => (
              <VideoCard key={video.id} video={video} progressPercent={progressLookup[video.id]} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
