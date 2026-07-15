import { Link } from "react-router-dom";

export default function VideoCard({ video, progressPercent }) {
  return (
    <Link to={`/videos/${video.id}`} className="video-card">
      <div className="video-card-thumb">
        <img src={video.thumbnail} alt={video.title} loading="lazy" />
        {typeof progressPercent === "number" && progressPercent > 0 && (
          <div className="video-card-progress">
            <div className="video-card-progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        )}
      </div>
      <div className="video-card-body">
        <span className="eyebrow">{video.category}</span>
        <h3>{video.title}</h3>
        <p>{video.description}</p>
      </div>
    </Link>
  );
}
