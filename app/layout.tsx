import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Lexend } from "next/font/google";
import Script from "next/script";
import { Shell } from "@/components/shell";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

const lexend = Lexend({
  subsets: ["latin"],
  variable: "--font-lexend",
});

const THEME_BOOT = `(function(){try{var theme="system";var raw=localStorage.getItem("symbolcomm.v1");if(raw){var parsed=JSON.parse(raw);if(parsed&&parsed.settings&&parsed.settings.theme)theme=parsed.settings.theme;}var dark=theme==="dark"||(theme!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var root=document.documentElement;root.classList.toggle("dark",dark);root.style.colorScheme=dark?"dark":"light";}catch(e){}})();`;

export const metadata: Metadata = {
  title: { default: "SymbolComm", template: "%s · SymbolComm" },
  description:
    "SymbolComm is a symbol board for children. Build messages, practice picture-exchange-style stages, and keep progress on this device.",
  applicationName: "SymbolComm",
  appleWebApp: { capable: true, title: "SymbolComm", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#145C8A" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1622" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${lexend.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <Script id="symbolcomm-theme" strategy="beforeInteractive">
          {THEME_BOOT}
        </Script>
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
