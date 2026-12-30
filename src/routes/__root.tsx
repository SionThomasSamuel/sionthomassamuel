import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#050507" },
      { name: "color-scheme", content: "dark" },
      { name: "format-detection", content: "telephone=no" },
      { title: "Sion Thomas Samuel | Developer, ACM Chess Player & Builder" },
      {
        name: "description",
        content:
          "Portfolio of Sion Thomas Samuel: developer, HridhAi Hackathon 2026 winner, Olympiad medalist, and FIDE Arena Candidate Master (ACM) based in Hyderabad, India.",
      },
      { name: "author", content: "Sion Thomas Samuel" },
      {
        name: "google-site-verification",
        content: "o4-2-IMv94YDRLauUBUSyW6iwOYe_YzOd0iw2x739ek",
      },
      {
        name: "robots",
        content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Sion Thomas Samuel" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/brand-favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/brand-icon.png", type: "image/png", sizes: "180x180" },
      { rel: "apple-touch-icon", href: "/brand-icon.png", sizes: "180x180" },
      {
        rel: "sitemap",
        type: "application/xml",
        title: "Sitemap",
        href: "https://sionthomassamuel.vercel.app/sitemap.xml",
      },
      {
        rel: "alternate",
        type: "text/plain",
        title: "Portfolio Summary for AI and Crawlers",
        href: "https://sionthomassamuel.vercel.app/llms.txt",
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
});

function NotFound() {
  return (
    <main
      aria-labelledby="nf-h"
      className="flex min-h-svh flex-col items-start justify-center gap-6 bg-background px-[var(--gutter-x,1.5rem)] py-20 text-foreground"
    >
      <p className="inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.22em] text-muted-foreground">
        <span className="font-semibold tabular-nums text-primary">404</span>
        <span className="h-px w-8 bg-primary/50" aria-hidden="true" />
        Off the board
      </p>
      <h1
        id="nf-h"
        className="max-w-3xl font-serif text-[clamp(2.75rem,6.5vw,5.25rem)] font-semibold leading-[0.96] tracking-[-0.024em] text-balance"
      >
        This square <span className="italic text-[var(--champagne-soft)]">doesn&apos;t exist.</span>
      </h1>
      <p className="max-w-[56ch] text-base leading-relaxed text-muted-foreground">
        The page you&apos;re looking for has moved or never existed. Head back to the main board.
      </p>
      <a
        href="/"
        className="btn-gold-primary inline-flex min-h-12 items-center rounded-full px-7 text-sm font-semibold"
      >
        Return home
      </a>
    </main>
  );
}

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&family=JetBrains+Mono:wght@400;500;600&family=Schibsted+Grotesk:wght@400;500;600;700&display=swap";

function GoogleFontsActivator() {
  useEffect(() => {
    const link = document.getElementById("google-fonts-stylesheet") as HTMLLinkElement | null;
    if (!link) return;
    const activate = () => {
      if (link.media !== "all") {
        link.media = "all";
      }
    };
    if (link.sheet) {
      activate();
      return;
    }
    link.addEventListener("load", activate, { once: true });
    return () => {
      link.removeEventListener("load", activate);
    };
  }, []);
  return null;
}

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="bg-background" style={{ backgroundColor: "#050507" }} suppressHydrationWarning>
      <head>
        <HeadContent />
        <link rel="preload" as="style" href={GOOGLE_FONTS_HREF} />
        <link
          id="google-fonts-stylesheet"
          rel="stylesheet"
          href={GOOGLE_FONTS_HREF}
          media="print"
          suppressHydrationWarning
        />
        <noscript>
          <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
        </noscript>
      </head>
      <body style={{ backgroundColor: "#050507", color: "#F6F4EF" }} suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <GoogleFontsActivator />
      <Outlet />
    </QueryClientProvider>
  );
}
