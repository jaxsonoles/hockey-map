import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hockey Map",
  description: "Map hockey players by teams and timelines, with development analytics.",
};

const NAV = [
  { href: "/players", label: "Explore" },
  { href: "/network", label: "Network" },
  { href: "/path", label: "Connections" },
  { href: "/timeline", label: "Timeline" },
  { href: "/compare", label: "Compare" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="border-b border-line bg-surface-1">
          <nav className="mx-auto flex max-w-7xl items-center gap-6 px-6 py-3">
            <Link href="/" className="font-semibold tracking-tight text-ink">
              Hockey Map
            </Link>
            <ul className="flex gap-4 text-sm text-ink-2">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-ink">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <span className="ml-auto rounded border border-line px-2 py-0.5 text-xs text-ink-muted">Mock data</span>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
