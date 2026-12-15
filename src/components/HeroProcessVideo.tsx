"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { BlurImage } from "@/components/BlurImage";

interface HeroProcessVideoProps {
  src?: string;
  poster?: string;
  ariaLabel?: string;
}

export function HeroProcessVideo({
  src = "/videos/hero-zine-process.mp4",
  poster = "/images/hero-video-poster.jpg",
  ariaLabel = "Video proses pembuatan custom photo zine A5 dan A6 Kalapaper mulai dari cetak lembar A4, lipat halaman, hingga jahit benang manual",
}: HeroProcessVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || hasError) return;

    video.muted = true;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    }
  }, [hasError, src]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden border border-pine/40 bg-ivory group">
      {hasError ? (
        <BlurImage
          src={poster}
          alt={ariaLabel}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 42vw"
          className="object-cover"
        />
      ) : (
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-label={ariaLabel}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => setHasError(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}

      {/* Minimal Play/Pause button in bottom-right corner */}
      {!hasError && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? "Jeda video proses pembuatan zine" : "Putar video proses pembuatan zine"}
          title={isPlaying ? "Jeda video" : "Putar video"}
          className="absolute bottom-3 right-3 w-10 h-10 inline-flex items-center justify-center bg-canvas/95 hover:bg-primary text-ink border border-ink rounded-full shadow-sm transition-colors cursor-pointer"
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4 ml-0.5" />
          )}
        </button>
      )}
    </div>
  );
}
