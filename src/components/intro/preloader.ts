// Decision 29: while the Preloader runs, html[data-preloader="running"]; it fires "preloader:exit" as the wipe begins.
// Call from useEffect. The check is deferred a microtask so the Preloader's own mount effects have run first.
// The failsafe never fires before the preloader's own minimum (--dur-preloader-min) plus its wipe could have ended.
import { tokenSeconds } from "@/lib/tokens";

export function afterPreloader(start: () => void, failsafe: number): () => void {
  let done = false;
  let timer = 0;
  const run = () => {
    if (done) return;
    done = true;
    window.removeEventListener("preloader:exit", run);
    window.clearTimeout(timer);
    start();
  };
  queueMicrotask(() => {
    if (done) return;
    if (document.documentElement.dataset.preloader === "running") {
      window.addEventListener("preloader:exit", run, { once: true });
      const floor = (tokenSeconds("--dur-preloader-min") || 3.5) + (tokenSeconds("--dur-panel") || 0.9) + 0.5;
      timer = window.setTimeout(run, Math.max(failsafe, floor) * 1000);
    } else {
      run();
    }
  });
  return () => {
    done = true;
    window.removeEventListener("preloader:exit", run);
    window.clearTimeout(timer);
  };
}
