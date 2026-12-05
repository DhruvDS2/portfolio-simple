"use client";

import { useId } from "react";
import a from "./ornament.module.css";

export function Ornament({ className = "" }: { className?: string }) {
  const clip = `ornament-${useId().replace(/[^a-z0-9]/gi, "")}`;
  return (
    <svg aria-hidden="true" className={`${a.art} ${className}`} width={150} height={44} viewBox="0 0 150 44">
      <clipPath id={clip}>
        <rect data-wipe="" x={62} y={0} width={26} height={44} />
      </clipPath>
      <path className={a.d} pathLength={1} d="M0 22H34" />
      <path className={a.d} pathLength={1} d="M116 22H150" />
      <circle className={a.d} pathLength={1} cx={62} cy={22} r={20} />
      <circle className={a.d} pathLength={1} cx={88} cy={22} r={20} />
      <path clipPath={`url(#${clip})`} strokeDasharray="4 4" d="M62 22H88" />
    </svg>
  );
}
