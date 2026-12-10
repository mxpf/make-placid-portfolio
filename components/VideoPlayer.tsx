"use client";

import { useEffect, useRef, useState } from "react";
import type { VideoMedia } from "@/lib/content";
import { columnImageSizes, ResponsiveImage } from "@/components/ResponsiveImage";
import { useMotionPreference } from "@/components/useMotionPreference";
import { motionPreferenceStore } from "@/lib/motion-preference.mjs";
import { withBasePath } from "@/lib/base-path";

// Ported from maxpfennig.haus. One playback model for lead videos and videos
// inside a row: nothing downloads until the video is near the viewport or
// someone presses play, playback pauses off screen and in a hidden tab, and
// autoplay follows the shared motion preference.
//
// Controls:
// - autoplay loops have no visible controls; the video surface itself is the
//   play/pause button (click, Enter or Space);
// - other videos show a poster with a play button, then play/pause controls;
// - `controls: true` adds visible controls to an autoplay loop;
// - `controls: false` hides them and leaves the surface as the button;
// - `audioControls: true` adds a mute button next to the play button.
export function VideoPlayer({
  media,
  autoplayDefault = false,
  inRow = false,
}: {
  media: VideoMedia;
  autoplayDefault?: boolean;
  inRow?: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const posterButton = useRef<HTMLButtonElement>(null);
  const playbackButton = useRef<HTMLButtonElement>(null);
  const transferFocus = useRef(false);
  const autoplay = media.autoplay ?? autoplayDefault;
  const { enabled: motionEnabled } = useMotionPreference();
  const autoplayAllowed = autoplay && motionEnabled;
  const [visible, setVisible] = useState(false);
  const [nearby, setNearby] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [intent, setIntent] = useState<"play" | "pause" | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(autoplay);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const showControls = media.controls === true || (!autoplay && media.controls !== false);
  const surfaceControlsPlayback = !showControls;
  const showAudioControls = showControls && media.audioControls === true;
  const showPoster = !autoplay && !started;
  const load = intent !== null || (nearby && autoplayAllowed);
  const poster = media.poster === "placeholder" ? undefined : media.poster;

  // Keep keyboard focus on the player when the poster button disappears.
  useEffect(() => {
    if (started && transferFocus.current) {
      (playbackButton.current ?? video.current)?.focus({ preventScroll: true });
      transferFocus.current = false;
    }
  }, [started]);

  // Turning motion off stops autoplay loops that are already running.
  useEffect(() => motionPreferenceStore.subscribe(() => {
    if (autoplay && motionPreferenceStore.getSnapshot() !== "on") {
      video.current?.pause();
      setIntent(null);
    }
  }), [autoplay]);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const visibility = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.1 });
    const proximity = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNearby(true);
    }, { rootMargin: "200px" });
    visibility.observe(element);
    proximity.observe(element);
    const onVisibilityChange = () => {
      setPageVisible(!document.hidden);
      if (document.hidden) video.current?.pause();
    };
    onVisibilityChange();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      visibility.disconnect();
      proximity.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.playbackRate = media.playbackRate ?? 1;
    const shouldPlay = visible && pageVisible && load &&
      (intent === "play" || (intent !== "pause" && autoplayAllowed));
    if (shouldPlay) {
      void element.play().catch(() => setPlaying(false));
    } else {
      element.pause();
    }
  }, [autoplayAllowed, intent, load, media.playbackRate, pageVisible, visible]);

  function togglePlayback() {
    setIntent(video.current?.paused === false ? "pause" : "play");
  }

  return (
    <div
      ref={frame}
      className={`${inRow ? "row-video " : ""}media-frame${autoplay ? " autoplay-video" : ""}${playing ? " is-playing" : ""}`}
      data-media-id={media.id}
      style={{ aspectRatio: media.ratio }}
    >
      <video
        ref={video}
        src={load ? withBasePath(media.src) : undefined}
        poster={poster ? withBasePath(poster) : undefined}
        preload="none"
        muted={muted}
        loop={autoplay}
        playsInline
        disablePictureInPicture
        role={surfaceControlsPlayback ? "button" : undefined}
        tabIndex={surfaceControlsPlayback ? 0 : undefined}
        aria-label={surfaceControlsPlayback ? `${playing ? "Pause" : "Play"} ${media.title}` : media.title}
        aria-pressed={surfaceControlsPlayback ? playing : undefined}
        onClick={surfaceControlsPlayback ? togglePlayback : undefined}
        onKeyDown={surfaceControlsPlayback ? (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          event.stopPropagation();
          togglePlayback();
        } : undefined}
        onLoadedMetadata={(event) => {
          event.currentTarget.playbackRate = media.playbackRate ?? 1;
        }}
        onPlay={() => {
          if (!started) transferFocus.current = document.activeElement === posterButton.current;
          setStarted(true);
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setIntent("pause");
          setPlaying(false);
        }}
        onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
        onError={() => {
          if (load) setFailed(true);
        }}
      >
        Your browser does not support this video.
      </video>
      {showPoster ? (
        <button
          ref={posterButton}
          type="button"
          className="video-poster"
          aria-label={`Play ${media.title}`}
          onClick={() => setIntent("play")}
        >
          {poster ? <ResponsiveImage src={poster} alt="" ariaHidden sizes={columnImageSizes} /> : null}
          <span className="play-triangle" aria-hidden="true" />
        </button>
      ) : showControls ? (
        <VideoControls
          title={media.title}
          playing={playing}
          muted={muted}
          showAudioControls={showAudioControls}
          playbackButton={playbackButton}
          onTogglePlayback={togglePlayback}
          onToggleMuted={() => setMuted(!muted)}
        />
      ) : null}
      {failed ? <a className="video-fallback" href={withBasePath(media.src)}>Open {media.title}</a> : null}
    </div>
  );
}

function VideoControls({
  title,
  playing,
  muted,
  showAudioControls,
  playbackButton,
  onTogglePlayback,
  onToggleMuted,
}: {
  title: string;
  playing: boolean;
  muted: boolean;
  showAudioControls: boolean;
  playbackButton: React.RefObject<HTMLButtonElement | null>;
  onTogglePlayback: () => void;
  onToggleMuted: () => void;
}) {
  return (
    <div className="video-control-group">
      <button
        ref={playbackButton}
        type="button"
        className="video-autoplay-toggle"
        aria-label={`${playing ? "Pause" : "Play"} ${title}`}
        onClick={(event) => {
          event.stopPropagation();
          onTogglePlayback();
        }}
      >
        <span className={playing ? "pause-icon" : "play-icon"} aria-hidden="true" />
      </button>
      {showAudioControls ? (
        <button
          type="button"
          className="video-autoplay-toggle"
          aria-label={`${muted ? "Unmute" : "Mute"} ${title}`}
          onClick={(event) => {
            event.stopPropagation();
            onToggleMuted();
          }}
        >
          <span className={muted ? "mute-icon" : "sound-icon"} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
