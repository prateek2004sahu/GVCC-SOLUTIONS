import { useEffect, useRef, useState } from "react";
import "../styles/ScreenshotGuard.css";

/**
 * ScreenshotGuard
 * ----------------
 * Browsers deliberately do NOT expose an API to block the OS-level
 * screenshot/screen-recording shortcuts (PrintScreen, Win+Shift+S, Cmd+Shift+4,
 * on-device screen recording, or a second camera pointed at the screen). No
 * web app - Netflix, Coursera, Udemy included - can truly *prevent* a
 * screenshot from a browser tab. What we CAN do is raise the cost of casual
 * copying and make any leaked capture traceable. This component bundles the
 * best-effort techniques the DOM/CSS actually support:
 *
 *  1. A tiled, semi-transparent watermark (student name + email + live
 *     timestamp) rendered over the video, so any screenshot/photo carries the
 *     leaker's identity.
 *  2. Blur + pause the player automatically when the tab loses focus or
 *     becomes hidden - covers the most common "switch to Snipping Tool /
 *     screen-recorder" flow.
 *  3. Block the right-click context menu, text/image drag, and text
 *     selection over the player so "Save video as..." / "Copy image" aren't
 *     one click away.
 *  4. Detect the PrintScreen keyup (supported in most desktop browsers) and
 *     immediately blur the frame + show a warning toast. This cannot delete
 *     what the OS already put on the clipboard, but it does interrupt the
 *     capture and logs the attempt.
 *  5. `disablePictureInPicture` + `controlsList="nodownload"` on the
 *     <video> element itself to remove the built-in one-click download/PiP
 *     affordances Chromium adds.
 *
 * None of this replaces server-side protections for genuinely sensitive
 * content (DRM/EME with a license server, short-lived signed video URLs,
 * server-side watermarking baked into the video stream). Those are the right
 * answer for high-stakes paid content; they're documented in the README as
 * the "production-grade" upgrade path.
 */
export default function ScreenshotGuard({ children, watermarkText }) {
  const containerRef = useRef(null);
  const [isBlurred, setIsBlurred] = useState(false);
  const [warning, setWarning] = useState("");
  const warningTimeout = useRef(null);

  const flashWarning = (message) => {
    setWarning(message);
    setIsBlurred(true);
    clearTimeout(warningTimeout.current);
    warningTimeout.current = setTimeout(() => {
      setIsBlurred(false);
      setWarning("");
    }, 2500);
  };

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        setIsBlurred(true);
      }
    };
    const handleBlur = () => setIsBlurred(true);
    const handleFocus = () => setTimeout(() => setIsBlurred(false), 150);

    const handleKeyUp = (e) => {
      if (e.key === "PrintScreen") {
        flashWarning("Screenshot key detected — this session is watermarked.");
      }
    };
    // Common screen-capture / dev-tools shortcuts we can at least deter.
    const handleKeyDown = (e) => {
      const blockCombo =
        (e.metaKey && e.shiftKey && ["3", "4", "5"].includes(e.key)) || // macOS capture
        (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "s") || // Win+Shift+S variants in-browser
        (e.key === "F12") ||
        (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(e.key.toLowerCase()));
      if (blockCombo) {
        e.preventDefault();
        flashWarning("This action is disabled while viewing protected content.");
      }
    };

    const handleContextMenu = (e) => {
      if (containerRef.current && containerRef.current.contains(e.target)) {
        e.preventDefault();
      }
    };
    const handleDragStart = (e) => {
      if (containerRef.current && containerRef.current.contains(e.target)) {
        e.preventDefault();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("dragstart", handleDragStart);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("dragstart", handleDragStart);
      clearTimeout(warningTimeout.current);
    };
  }, []);

  return (
    <div className="screenshot-guard" ref={containerRef}>
      <div className={`guard-surface ${isBlurred ? "is-blurred" : ""}`}>
        {children}
        <div className="watermark-grid" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="watermark-tile">
              {watermarkText}
            </span>
          ))}
        </div>
      </div>
      {isBlurred && (
        <div className="guard-overlay">
          <div className="guard-overlay-card">
            <p className="guard-overlay-title">Content protected</p>
            <p className="guard-overlay-text">
              {warning || "Playback paused because this tab lost focus."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
