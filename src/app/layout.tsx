import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { ThemeInit } from "@/components/theme-init";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import "./globals.css";

const hasClerk = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  applicationName: APP_NAME,
  title: {
    default: `${APP_NAME} — one calm place for code, cooking, money, life, and movement`,
    template: `%s · ${APP_NAME}`,
  },
  description: `${APP_TAGLINE} A private, practical AI assistant for everyday life.`,
  keywords: [
    "AI assistant",
    "coding assistant",
    "cooking assistant",
    "earning money",
    "daily life planner",
    "exercise timer",
    "relaxation",
  ],
  authors: [{ name: "LifePilot AI" }],
  openGraph: {
    title: `${APP_NAME} — your everyday copilot`,
    description: APP_TAGLINE,
    type: "website",
    siteName: APP_NAME,
    url: appUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_NAME} — your everyday copilot`,
    description: APP_TAGLINE,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f2e8" },
    { media: "(prefers-color-scheme: dark)", color: "#08120f" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const content = (
    <>
      <ThemeInit />
      {children}
      <Toaster
        position="bottom-center"
        toastOptions={{
          classNames: {
            toast:
              "!bg-[var(--surface)] !text-[var(--foreground)] !border-[var(--border)] !shadow-lift",
            description: "!text-[var(--muted)]",
            actionButton: "!bg-[var(--primary)] !text-[var(--primary-foreground)]",
          },
        }}
      />
    </>
  );

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {hasClerk ? <ClerkProvider>{content}</ClerkProvider> : content}
      </body>
    </html>
  );
}
