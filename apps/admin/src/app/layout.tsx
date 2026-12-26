import "@fontsource/mukta-malar/400.css";
import "@fontsource/mukta-malar/500.css";
import "@fontsource/mukta-malar/700.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { brand } from "@/config/brand";
import { SessionGate, SessionProvider } from "@/features/session";
import { Shell } from "./Shell";

export const metadata: Metadata = {
  title: { default: `${brand.name} Admin`, template: `%s – ${brand.name} Admin` },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#faf6eb" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          <SessionGate>
            <Shell>{children}</Shell>
          </SessionGate>
        </SessionProvider>
      </body>
    </html>
  );
}
