import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "TheMoonDevs - From idea to release",
  applicationName: "TheMoonDevs",
  description:
    "An independent creative studio publishing assistant for film and music.",
  icons: {
    icon: [
      { url: "/brand/themoondevs.svg", type: "image/svg+xml" },
      { url: "/brand/favicon.png", type: "image/png", sizes: "32x32" },
    ],
  },
  openGraph: {
    title: "TheMoonDevs - From idea to release",
    description: "Turn your creative brief into publish-ready YouTube content.",
    type: "website",
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `try{document.documentElement.dataset.theme=localStorage.getItem('idea-machine-theme')==='light'?'light':'dark'}catch{document.documentElement.dataset.theme='dark'}` }} /></head>
      <body>{children}</body>
    </html>
  );
}



