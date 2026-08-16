import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HKUST 新生 12 组｜“12”生笑！",
  description: "认识 HKUST 新生 12 组的组家长与二十三位新生，在山海之间开启我们的科大故事。",
  metadataBase: new URL("https://hkust-group-12-2030.charles2023.chatgpt.site"),
  openGraph: {
    title: "HKUST 新生 12 组｜“12”生笑！",
    description: "认识 12 组的组家长与二十三位新生，在山海之间开始我们的科大故事。",
    images: [{ url: "/og.png", width: 1536, height: 1024, alt: "HKUST 新生 12 组手绘纪念册封面" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "HKUST 新生 12 组｜“12”生笑！",
    description: "认识 12 组的组家长与二十三位新生，在山海之间开始我们的科大故事。",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
