"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { copyFor } from "@/lib/i18n";
import { setSettings, useDB } from "@/lib/store";

const THEME_CYCLE = ["system", "light", "dark"] as const;

function useOnline(): boolean {
  return useSyncExternalStore(
    (callback) => {
      window.addEventListener("online", callback);
      window.addEventListener("offline", callback);
      return () => {
        window.removeEventListener("online", callback);
        window.removeEventListener("offline", callback);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const db = useDB();
  const t = copyFor(db.settings.language);
  const path = usePathname();
  const online = useOnline();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  const links = [
    { href: "/dashboard", label: t.navBoard },
    { href: "/builder", label: t.navBuild, count: db.draft.length },
    { href: "/modules", label: t.navLearn },
    { href: "/admin", label: t.navParent },
  ] as const;

  return (
    <div style={{ ["--symbol" as string]: `${db.settings.symbolSize}px` }}>
      <a className="skip-link" href="#content">
        {t.skip}
      </a>
      <header className="no-print sticky top-0 z-30 border-b border-sc-line bg-sc-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2">
          <Link href="/dashboard" className="text-lg font-extrabold text-sc-ink">
            {t.appName}
          </Link>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="btn btn-secondary min-h-11 px-3"
              aria-label={t.size}
              onClick={() => setSettings({ symbolSize: Math.max(100, db.settings.symbolSize - 20) })}
            >
              A−
            </button>
            <button
              type="button"
              className="btn btn-secondary min-h-11 px-3"
              aria-label={t.size}
              onClick={() => setSettings({ symbolSize: Math.min(200, db.settings.symbolSize + 20) })}
            >
              A+
            </button>
            <button
              type="button"
              className="btn btn-secondary min-h-11 px-3"
              aria-pressed={db.settings.language === "es"}
              onClick={() => setSettings({ language: db.settings.language === "en" ? "es" : "en" })}
            >
              {db.settings.language === "en" ? "ES" : "EN"}
            </button>
            <button
              type="button"
              className="btn btn-secondary min-h-11 px-3"
              aria-label={t.theme}
              onClick={() => {
                const index = THEME_CYCLE.indexOf(db.settings.theme);
                setSettings({ theme: THEME_CYCLE[(index + 1) % THEME_CYCLE.length] });
              }}
            >
              {db.settings.theme === "dark" ? t.themeDark : db.settings.theme === "light" ? t.themeLight : t.themeSystem}
            </button>
          </div>
        </div>
      </header>
      {!online ? (
        <p className="no-print bg-sc-soft px-4 py-2 text-center text-sm font-semibold text-sc-ink" role="status">
          {t.offline}
        </p>
      ) : null}
      <main id="content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 pb-28">
        {children}
      </main>
      <footer className="no-print mx-auto w-full max-w-6xl px-4 pb-24 text-sm text-sc-muted">
        <p>{t.footerDisclaimer}</p>
        <p className="mt-1">
          <Link className="font-bold text-sc-primary" href="/privacy">
            {t.privacyLink}
          </Link>
          {" · "}
          {t.mulberryCredit}
        </p>
        {installEvent ? (
          <button
            type="button"
            className="btn btn-secondary mt-3"
            onClick={() => {
              void installEvent.prompt();
              setInstallEvent(null);
            }}
          >
            {t.install}
          </button>
        ) : (
          <p className="mt-2">{t.installHelp}</p>
        )}
      </footer>
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-sc-line bg-sc-card pb-[env(safe-area-inset-bottom)]" aria-label={t.appName}>
        <ul className="mx-auto flex max-w-6xl justify-around px-2 py-1">
          {links.map((link) => {
            const current = path === link.href;
            return (
              <li key={link.href}>
                <Link className="nav-btn" href={link.href} aria-current={current ? "page" : undefined}>
                  <span>{link.label}</span>
                  {"count" in link && link.count > 0 ? <span className="text-xs">{link.count}</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
};
