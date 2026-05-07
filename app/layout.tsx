import type { Metadata } from "next";
import { LORE } from "@/lib/lore";
import "./globals.css";
import "./terminal.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://r00tsh.martincasais.com"),
  title: LORE.hostname,
  description: `Recovery console for ${LORE.hostname}`,
  openGraph: {
    images: ["/og-image.png"],
  },
  twitter: {
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-full overflow-hidden">{children}</body>
    </html>
  );
}
