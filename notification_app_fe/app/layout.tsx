import type { Metadata } from "next";
import type { ReactNode } from "react";
import ThemeRegistry from "@/components/theme-registry";

export const metadata: Metadata = {
  title: "Campus Notifications",
  description: "Priority inbox and notification dashboard for campus updates."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ThemeRegistry>{children}</ThemeRegistry>
      </body>
    </html>
  );
}
