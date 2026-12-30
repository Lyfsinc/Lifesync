import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import { restoreAppearance } from "./theme";
import Landing from "./page";
import Pricing from "./pricing/page";
import { Privacy } from "./privacy";
import { Brand } from "./ui";
const Workspace = lazy(() => import("./session"));
import "./globals.css";
import "./tracker.css";
import "./upgrade.css";
import "./admin/console.css";
import "./world.css";
import "./responsive.css";
import "./journey.css";
import "./food.css";
import "./tour.css";
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  (window as any).lsInstall = e;
  window.dispatchEvent(new Event("ls-install"));
});

const path = location.pathname.replace(/\/+$/, "") || "/";
if (import.meta.env.PROD && "serviceWorker" in navigator && path === "/app") {
  navigator.serviceWorker
    .register("/sw.js", { updateViaCache: "none" })
    .catch(() => {});
}
restoreAppearance();
createRoot(document.getElementById("root")!).render(
  path === "/" ? (
    <Landing />
  ) : path === "/pricing" ? (
    <Pricing />
  ) : path === "/privacy" ? (
    <Privacy />
  ) : (
    <Suspense
      fallback={
        <main className="loading">
          <Brand />
          <p>Opening LifeSync…</p>
        </main>
      }
    >
      <Workspace />
    </Suspense>
  ),
);
