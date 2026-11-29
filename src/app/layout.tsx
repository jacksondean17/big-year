import type { Metadata, Viewport } from "next";
import { Fraunces, Spectral, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import { AuthButton } from "@/components/auth-button";
import { DesktopNavLinks, MobileTabBar } from "@/components/site-nav";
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6efe4" },
    { media: "(prefers-color-scheme: dark)", color: "#15110d" },
  ],
  width: "device-width",
  initialScale: 1,
};

// Follow the OS color scheme. Runs before paint to avoid a light flash.
// Admin pages stay light: they use hard-coded light palettes for charts/tables.
const THEME_SCRIPT = `(function(){try{var m=window.matchMedia("(prefers-color-scheme: dark)");function a(){document.documentElement.classList.toggle("dark",m.matches&&!location.pathname.startsWith("/admin"))}a();m.addEventListener("change",a)}catch(e){}})();`;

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
  const userId = session?.user.id ?? null;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body
        className={`${displayFont.variable} ${bodyFont.variable} ${monoFont.variable} antialiased`}
      >
        <SignInPromptProvider>
          <header className="site-header">
            <div className="mx-auto flex h-full max-w-6xl items-center gap-4 px-4">
              <Link href="/" className="brand shrink-0">
                <span className="brand-mark" aria-hidden="true" />
                The Big Year
              </Link>
              <nav
                aria-label="Main"
                className="hidden md:flex flex-1 items-center justify-center gap-0.5 min-w-0"
              >
                <DesktopNavLinks isLoggedIn={isLoggedIn} />
              </nav>
              <div className="ml-auto md:ml-0 shrink-0">
                <AuthButton />
              </div>
            </div>
          </header>
          <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:pt-8 md:pb-16">
            {children}
          </main>
          <MobileTabBar isLoggedIn={isLoggedIn} userId={userId} />
        </SignInPromptProvider>
      </body>
    </html>
  );
}
