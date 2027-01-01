import "@fontsource/mukta-malar/400.css";
import "@fontsource/mukta-malar/500.css";
import "@fontsource/mukta-malar/700.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Sync } from "@/features/account";
import { brand } from "@/config/brand";
import { LangSwitch } from "@/features/learn";
import { ChatWidget } from "@/features/support";
import { SiteHeader } from "@/shared/Header";
import { themeScript } from "@/shared/Theme";
import { hasBackend } from "@/shared/server/backend";

export const metadata: Metadata = {
  title: { default: `${brand.name} – ${brand.tagline}`, template: `%s – ${brand.name}` },
  description: brand.description,
};
export const viewport: Viewport = { themeColor: "#faf6eb" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <SiteHeader accounts={hasBackend()} language={<LangSwitch />} />
        {children}
        <Sync />
        <ChatWidget />
      </body>
    </html>
  );
}
