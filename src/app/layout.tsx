import type { Metadata } from "next";
import { LanguageProvider } from "@/contexts/LanguageContext";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ho Thi Bi High School – Grade 10 Outdoor Math Activity",
  description:
    "Real-World Applications of Trigonometric Relations in Triangles",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#F8FAFC] text-[#0F172A] font-sans selection:bg-amber-200 selection:text-slate-950">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
