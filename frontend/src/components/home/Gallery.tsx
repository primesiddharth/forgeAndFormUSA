"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ContentImage } from "@/components/shared/ContentImage";

const photos = [
  { src: "https://res.cloudinary.com/jdemi462/image/upload/v1796240535/h4.jpg", alt: "Strength equipment in a training studio", caption: "Find your strength" },
  { src: "https://res.cloudinary.com/jdemi462/image/upload/v1796240515/a2.jpg", alt: "Members supporting one another during training", caption: "Train with purpose" },
  { src: "https://res.cloudinary.com/jdemi462/image/upload/v1796240532/h5.jpg", alt: "A small group training session", caption: "Build consistency" },
  { src: "https://res.cloudinary.com/jdemi462/image/upload/v1796240519/b3.jpg", alt: "Movement and fitness outdoors", caption: "Make room to move" },
];

export function Gallery() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia(section);
    media.add("(min-width: 900px)", () => {
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth + 80);
      gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: { trigger: section, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 0.7, invalidateOnRefresh: true },
      });
    });
    return () => media.revert();
  }, { scope: sectionRef });

  return (
    <section className="gallery-section" ref={sectionRef}>
      <div className="gallery-section__heading shell">
        <p className="eyebrow">Good work, good people</p>
        <h2>Find your place<br />in the room.</h2>
        <span>REAL PEOPLE. ROOM TO GROW.</span>
      </div>
      <div className="gallery-track" ref={trackRef}>
        {photos.map((photo, index) => (
          <figure className="gallery-card" key={photo.src}>
            <div className="gallery-card__image"><ContentImage src={photo.src} alt={photo.alt} sizes="(max-width: 899px) 85vw, 45vw" className="cover-image" /></div>
            <figcaption><span>0{index + 1}</span>{photo.caption}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
