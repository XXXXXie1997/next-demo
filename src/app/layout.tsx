import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "xieBrotato",
  description: "一个像素风 Roguelite 生存射击小游戏",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh">
      <body>{children}</body>
    </html>
  );
}
