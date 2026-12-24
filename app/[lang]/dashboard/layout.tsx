import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function DashboardRoot({ children }: LayoutProps<"/[lang]/dashboard">) {
  return children;
}
