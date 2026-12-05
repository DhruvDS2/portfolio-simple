import Image from "next/image";
import { site } from "@content/site";
import { DESKTOP_QUERY } from "@/lib/constants";
import s from "./intro.module.css";

export function HeroPortrait() {
  const { portrait } = site.intro;
  return <Image src={portrait.src} alt={portrait.alt} fill priority sizes={`${DESKTOP_QUERY} 50vw, 100vw`} className={s.image} />;
}
