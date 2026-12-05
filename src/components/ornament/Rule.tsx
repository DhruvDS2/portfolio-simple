import a from "./ornament.module.css";

export function Rule({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`${a.rule} ${className}`} />;
}
