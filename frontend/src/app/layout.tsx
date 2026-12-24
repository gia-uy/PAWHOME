import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { ToastProvider } from "@/components/ui";
import { AuthProvider } from "@/context/AuthContext";
import { ChatProvider } from "@/context/ChatContext";
import "./globals.css";

const titanOne = localFont({
  src: "./fonts/TitanOne-Regular.ttf",
  variable: "--font-titan",
  weight: "400",
  display: "swap",
});

const baloo2 = localFont({
  src: "./fonts/Baloo2-VariableFont_wght.ttf",
  variable: "--font-baloo",
  weight: "400 800",
  display: "swap",
});

const nunito = localFont({
  src: "./fonts/Nunito-VariableFont_wght.ttf",
  variable: "--font-nunito",
  weight: "200 1000",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PawHome - Kết nối yêu thương, tìm lại mái nhà",
  description:
    "Website tìm kiếm thú cưng thất lạc, tìm chủ và kết nối nhận nuôi.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${titanOne.variable} ${baloo2.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>
          <AuthProvider><ChatProvider>{children}</ChatProvider></AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
