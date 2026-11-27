"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";

export interface CollectionCardProps {
  slug: string;
  title: string;
  filename: string;
  /* FUTURE VIDEO PREVIEW: Uncomment `videoSrc` when public/components/<slug>.mp4 files are added
  videoSrc?: string;
  */
  priority?: boolean;
  /**
   * FUTURE "NEW" TAG UI:
   * By default, current catalog components do not show a "New" tag.
   * When a new component drops in the future:
   * Pass `isNew={true}` to render the superscript shimmering gleam tag.
   */
  isNew?: boolean;
}

export function CollectionCard({
  slug,
  title,
  filename,
  priority = false,
  isNew = false,
}: CollectionCardProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  const imageSrc = filename.startsWith("/")
    ? filename
    : `/${filename}`;

  return (
    <Link
      href={`/showcase/${slug}`}
      className="card"
    >
      <div className="card-media">
        <Image
          src={imageSrc}
          alt={title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          priority={priority}
          className={`card-poster ${isLoaded ? "is-loaded" : ""}`}
          onLoad={() => setIsLoaded(true)}
        />
        {/*
          FUTURE VIDEO PREVIEW GUIDE:
          When component preview videos are added to `public/components/<slug>.mp4`:
          1. Uncomment `.card-video` and `.card-replay` in `collection.css`.
          2. Uncomment the `<video>` element below and play/pause it on card mouseEnter/mouseLeave:
          <video
            src={videoSrc || `/components/${slug}.mp4`}
            muted
            loop
            playsInline
            preload="none"
            className="card-video"
          />
        */}
      </div>

      <div className="card-info">
        <div className="card-title-row">
          <span className="card-title">{title}</span>
          {isNew && <span className="card-tag-new">NEW</span>}
        </div>
      </div>
    </Link>
  );
}
