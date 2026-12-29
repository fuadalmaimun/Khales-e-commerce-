import type { Metadata } from "next";
import { SHOP } from "@/lib/data";
import { getSettings } from "@/lib/api";

export const metadata: Metadata = {
  title: "যোগাযোগ | Contact Khales Product",
  description:
    "খালেস প্রোডাক্টে যোগাযোগ করুন — ফোন/WhatsApp 01324-197067, ইমেইল khalesproduct@gmail.com, ঠিকানা পূর্ব রশিদাবাদ, কিশোরগঞ্জ।",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "যোগাযোগ | Contact — খালেস প্রোডাক্ট",
    description: "ফোন/WhatsApp: 01324-197067 — অর্ডার ও যেকোনো জিজ্ঞাসায় যোগাযোগ করুন।",
    images: [{ url: "/images/logo.jpg", alt: "খালেস প্রোডাক্ট লোগো" }],
  },
};

export default async function ContactPage() {
  const s = await getSettings();
  const phone = s.phone || SHOP.phone;
  const whatsapp = String(s.whatsapp || SHOP.whatsapp).replace(/\D/g, "");
  const cards = [
    { icon: "📞", title: "ফোন / WhatsApp", value: phone, href: `tel:+88${phone.replace("-", "")}` },
    { icon: "💬", title: "WhatsApp মেসেজ", value: "মেসেজ পাঠান", href: `https://wa.me/${whatsapp}` },
    { icon: "✉️", title: "ইমেইল", value: s.email || SHOP.email, href: `mailto:${s.email || SHOP.email}` },
    { icon: "📍", title: "ঠিকানা", value: s.address || SHOP.address, href: undefined },
  ];
  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep mb-2">যোগাযোগ করুন</h1>
      <p className="text-gray-600 mb-6">
        অর্ডার, ডেলিভারি বা পণ্য সম্পর্কে যেকোনো জিজ্ঞাসায় আমাদের সাথে যোগাযোগ করুন।
        প্রস্তুতকারক: {s.manufacturer || SHOP.manufacturer}।
      </p>
      <div className="grid sm:grid-cols-2 gap-4">
        {cards.map((c) => {
          const inner = (
            <>
              <p className="text-4xl" aria-hidden>{c.icon}</p>
              <h2 className="font-extrabold text-deep text-lg mt-2">{c.title}</h2>
              <p className="text-gray-700 mt-1 break-all">{c.value}</p>
            </>
          );
          const cls = "bg-cream border border-mint rounded-2xl p-6 text-center block hover:shadow-md transition";
          return c.href ? (
            <a key={c.title} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={cls}>{inner}</a>
          ) : (
            <div key={c.title} className={cls}>{inner}</div>
          );
        })}
      </div>
      <div className="bg-mint rounded-2xl p-5 mt-6 text-center">
        <p className="font-bold text-deep">🚚 ডেলিভারি তথ্য</p>
        <p className="text-gray-700 mt-1">
          ঢাকার ভিতরে ৳{s.deliveryDhaka ?? SHOP.deliveryDhaka} • ঢাকার বাইরে সারাদেশে ৳{s.deliveryOutside ?? SHOP.deliveryOutside} • ক্যাশ অন ডেলিভারি উপলব্ধ
        </p>
      </div>
    </div>
  );
}
