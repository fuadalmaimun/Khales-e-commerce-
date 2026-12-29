import type { Metadata } from "next";
import TrackClient from "./TrackClient";

export const metadata: Metadata = {
  title: "অর্ডার ট্র্যাক করুন | Track Order",
  description: "খালেস প্রোডাক্টের অর্ডারের অবস্থা জানুন অর্ডার নম্বর ও মোবাইল নম্বর দিয়ে।",
  alternates: { canonical: "/track-order" },
};

export default function TrackOrderPage() {
  return <TrackClient />;
}
