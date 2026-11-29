import type { Metadata, Viewport } from "next";
import { Fraunces, Spectral, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import { AuthButton } from "@/components/auth-button";
import { MobileNav } from "@/components/mobile-nav";
import { DesktopNavLinks } from "@/components/site-nav";
import { SignInPromptProvider } from "@/components/sign-in-prompt";
import { createClient } from "@/lib/supabase/server";
import "./globals.css";

const displayFont = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const bodyFont = Spectral({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const monoFont = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  title: "The Big Year Challenges",
  description: "A year of meaningful challenges",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "The Big Year",
  },
};

export const viewport: Viewport = {
  themeColor: "#f8f1e6",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Only needs a yes/no for nav hints; middleware has already validated the token.
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const isLoggedIn = !!session;

  return (
    <html lang="en">
      <body
        className={`${displayFont.variable} ${bodyFont.variable} ${monoFont.variable} art-body antialiased`}
      >
        <div className="filigree-layer" aria-hidden="true" />
        <SignInPromptProvider>
          <header className="site-header">
            <div className="header-inner mx-auto max-w-5xl px-4 py-3 min-w-0">
              <Link href="/" className="brand text-xl tracking-tight shrink-0">
                The Big Year
              </Link>
              <nav
                aria-label="Main"
                className="hidden md:flex items-center gap-1 overflow-x-auto min-w-0"
              >
                <DesktopNavLinks isLoggedIn={isLoggedIn} />
                <span className="mx-1 h-5 w-px bg-border shrink-0" aria-hidden="true" />
                <AuthButton />
              </nav>
              <MobileNav isLoggedIn={isLoggedIn} />
            </div>
          </header>
          <main className="content-wrap mx-auto max-w-5xl px-4 py-6 sm:py-8">
            {children}
          </main>
        </SignInPromptProvider>
      </body>
    </html>
  );
}
