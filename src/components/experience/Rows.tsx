"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import type { ExperienceEntry } from "@content/site";
import { DESKTOP_QUERY } from "@/lib/constants";
import { tokenSeconds } from "@/lib/tokens";
import s from "./exp.module.css";

// One row open at a time. Hover held for --exp-intent opens a row; a click, Enter or Space toggles it. On desktop the
// newest row starts open; on phones every row starts closed.
export function Rows({ entries }: { entries: ExperienceEntry[] }) {
  const [open, setOpen] = useState<string | null>(entries[entries.length - 1]?.id ?? null);
  const intent = useRef(0);

  useEffect(() => {
    if (!matchMedia(DESKTOP_QUERY).matches) setOpen(null);
    return () => clearTimeout(intent.current);
  }, []);

  const hold = (id: string) => (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(intent.current);
    intent.current = window.setTimeout(() => setOpen(id), tokenSeconds("--exp-intent") * 1000);
  };
  const release = () => clearTimeout(intent.current);

  return (
    <ol className={s.rows}>
      {entries.map((e, i) => {
        const isOpen = open === e.id;
        return (
          <li key={e.id} data-open={isOpen || undefined} className={s.row}>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`exp-${e.id}`}
              onClick={() => setOpen(isOpen ? null : e.id)}
              onPointerEnter={hold(e.id)}
              onPointerLeave={release}
              className={s.head}
            >
              <span className={s.who}>
                <span className={s.index}>{String(i + 1).padStart(2, "0")}</span>
                <span className={s.name}>{e.name}</span>
              </span>
              <span className={s.end}>
                <span className={s.dates}>{e.dates}</span>
                <span aria-hidden="true" className={s.x}>
                  ×
                </span>
              </span>
            </button>
            <div id={`exp-${e.id}`} role="region" aria-label={e.name} inert={!isOpen} className={s.reveal}>
              <div className={s.clip}>
                <div className={s.panel}>
                  <div className={s.info}>
                    <p className={s.role}>{e.role}</p>
                    <p className={s.org}>{e.org}</p>
                    <p className={s.desc}>{e.description}</p>
                    <p className={s.stat}>
                      {e.stat.value && <span className={s.value}>{e.stat.value}</span>}
                      <span className={s.label}>{e.stat.label}</span>
                    </p>
                  </div>
                  <div className={s.media}>
                    <Image src={e.image.src} alt={e.image.alt} fill sizes={`${DESKTOP_QUERY} 40vw, 100vw`} className={s.img} />
                  </div>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
