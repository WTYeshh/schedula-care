import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Schedula — Minimal Appointment Scheduling SaaS",
  description:
    "Production-style appointment scheduling SaaS with modular architecture, Aiven PostgreSQL, Valkey, and Kafka.",
};

const themeHydrationScript = `
  (function() {
    try {
      var saved = localStorage.getItem('schedula_theme');
      var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (saved === 'dark' || (!saved && prefersDark)) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (e) {}
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeHydrationScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased text-black dark:text-white min-h-screen relative selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black`}
      >
        {/* Full-bleed Wallpaper Background */}
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-50 pointer-events-none bg-cover bg-center bg-no-repeat bg-fixed"
          style={{ backgroundImage: "url('/BG.png')" }}
        />
        {/* Theme Contrast Overlay */}
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-40 pointer-events-none bg-white/60 dark:bg-black/75 backdrop-blur-[1px] transition-colors duration-200"
        />

        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
