import type { Metadata } from "next";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ho Thi Bi High School – Grade 10 Outdoor Math Activity",
  description:
    "Real-World Applications of Trigonometric Relations in Triangles",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="warm" className="h-full antialiased">
      <body className="min-h-full bg-[var(--page-bg)] text-[var(--text)] font-sans selection:bg-[var(--selection-bg)] selection:text-[var(--text)]">
        <ThemeProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
