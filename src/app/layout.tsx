import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const vazirmatn = localFont({
  src: [
    { path: "../../public/fonts/Vazirmatn-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../public/fonts/Vazirmatn-Medium.ttf", weight: "500", style: "normal" },
    { path: "../../public/fonts/Vazirmatn-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-vazir",
  display: "swap",
});

export const metadata: Metadata = {
  title: "سامانه هوشمند مشارکت‌یار | گزارش عملکرد اداره کل هماهنگی شبکه‌های مردمی",
  description:
    "فصل دوم کتابچه جامع اداره کل هماهنگی شبکه‌های مردمی — استخراج، تحلیل و ارزشیابی عملکرد بر اساس فایل‌های CSV سامانه راهنیکان",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className={`${vazirmatn.variable} antialiased bg-background text-foreground`}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
