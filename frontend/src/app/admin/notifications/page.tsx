import type { Metadata } from "next";
import NotificationsClient from "./NotificationsClient";
export const metadata: Metadata = {
  title: "Push Notifications | Khales Admin",
  description: "Khales Product admin panel.",
  robots: { index: false, follow: false },
};
export default function Page() { return <NotificationsClient />; }
