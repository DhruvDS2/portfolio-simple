import type { ReactNode } from "react";
import { site } from "@content/site";
import { Emph } from "@/components/ui/Emph";
import { hasMedia, isFilled } from "@/lib/content";
import { Ticker } from "@/components/intro/Ticker";
import { AskAi, BackToTop, FooterMotion } from "./FooterParts";
import f from "./footer.module.css";

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={f.icon}>
    {d}
  </svg>
);
const social = (label: string) => site.socials.find((l) => l.label === label)?.href ?? "";
const pills = [
  {
    label: "GitHub",
    href: social("GitHub"),
    icon: icon(<path d="M12 .5A11.5 11.5 0 0 0 8.36 22.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />),
  },
  {
    label: "LinkedIn",
    href: social("LinkedIn"),
    icon: icon(<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3V9.5Zm6.5 0h3.8v1.6h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.7V21h-4V9.5Z" />),
  },
  {
    label: "X",
    href: social("X"),
    icon: icon(<path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z" />),
  },
  {
    label: site.ui.footer.emailLabel,
    href: `mailto:${site.email}`,
    icon: icon(<path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm.8 2v.3L12 12.6l8.2-5.3V7H3.8Zm16.4 2.6L12 14.9 3.8 9.6V17h16.4V9.6Z" />),
  },
  {
    label: "Devpost",
    href: social("Devpost"),
    icon: icon(<path d="M6 1.6 0 12l6 10.4h12L24 12 18 1.6H6Zm1.6 4.1h3.94c3.6 0 6.28 1.7 6.28 6.31 0 4.44-3.21 6.3-6.46 6.3H7.6V5.7Zm2.51 2.45v7.71h1.24c2.65 0 3.87-1.55 3.87-3.86 0-2.57-1.1-3.85-3.77-3.85h-1.34Z" />),
  },
  {
    label: site.ui.footer.cv,
    href: hasMedia(site.resumePath) ? site.resumePath : "",
    icon: icon(<path fillRule="evenodd" d="M6.5 2H14l6 6v12.5a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 5 20.5v-17A1.5 1.5 0 0 1 6.5 2Zm.25 1.75v16.5h11.5V9H13V3.75H6.75Zm8 .7V7.25h2.8l-2.8-2.8ZM8.5 12.25h7V14h-7v-1.75Zm0 3.5h7v1.75h-7v-1.75Z" />),
  },
].filter((s) => isFilled(s.href));

// SAY HI (NAVY): the ticker as a band along the top; "Say hi." and the email on the left, the one-line ask-your-AI row on
// the right, and the © line, the icon + label link pills and back-to-top along the bottom. #hi is the nav "Say hi" target.
export function Footer() {
  const t = site.ui.footer;
  return (
    <footer id="hi" data-section="hi" aria-label={site.ui.sections.hi} className={f.footer}>
      <Ticker />
      <FooterMotion className={f.inner}>
        <div className={f.main}>
          <div data-reveal="left" className={f.left}>
            <p className={f.kicker}>{t.kicker}</p>
            <h2 className={f.head}>
              <Emph text={t.headline} accent />
            </h2>
            <a href={`mailto:${site.email}`} className={f.email}>
              {site.email} <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div data-reveal="right">
            <AskAi />
          </div>
        </div>

        <div className={f.bottom}>
          <p className={f.copy}>{t.copyright}</p>
          <ul className={f.links}>
            {pills.map((s) => (
              <li key={s.label}>
                <a href={s.href} {...(s.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })} className={f.pill}>
                  {s.icon}
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <BackToTop className={f.top} iconClassName={f.icon} />
        </div>
      </FooterMotion>
    </footer>
  );
}
