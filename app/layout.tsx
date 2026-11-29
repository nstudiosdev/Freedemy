import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Script from "next/script";

import { Toaster } from "@/components/ui/sonner";
import { WatermarkFooter } from "@/components/watermark-footer";

import "./globals.css";

/* One family, the whole product: JetBrains Mono carries the prompt, the
   labels, the code and the prose, the way a terminal does. Self-hosted
   through next/font, so every token that names a family goes through the
   hashed variable below, never a literal. */
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const TITLE = "Freedemy — turn a coding lecture into a course you can pass";
const DESCRIPTION =
  "Paste a YouTube coding or computer-science lecture and get chapters, notes, assignments and a tutor that checks your mistakes against the exact moment in the video.";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: "%s · Freedemy",
  },
  description: DESCRIPTION,
  applicationName: "Freedemy",
  category: "education",
  openGraph: {
    type: "website",
    siteName: "Freedemy",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/freedemy.png", width: 1536, height: 1024, alt: "Freedemy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/freedemy.png"],
  },
};

/* Runs before paint so the stored preference never flashes the wrong ground.
   The CLI look is night-first, so dark is the default when nothing is stored. */
const themeScript =
  "try{var s=localStorage.getItem('freedemy-theme');var d=s?s==='dark':true;var r=document.documentElement;r.setAttribute('data-theme',d?'dark':'light');r.style.colorScheme=d?'dark':'light';}catch(e){}";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      // The inline script below sets the attribute before paint, so it differs from the server output.
      suppressHydrationWarning
      className={`${jetbrainsMono.variable} h-full`}
    >
      <head>
        <Script id="theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
      </head>
      {/* CLI + Neo-Brutalism: #0C0C0C desk · #101010 window · #BDBDBD text ·
          #FFFFFF strong · green #B6F36A prompt · purple #756A9E frame. */}
      <body className="flex min-h-full flex-col antialiased bg-background text-foreground">
        <div className="flex flex-1 flex-col">{children}</div>
        <WatermarkFooter />
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
