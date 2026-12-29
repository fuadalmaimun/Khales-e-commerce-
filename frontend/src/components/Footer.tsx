"use client";
import Image from "next/image";
import Link from "next/link";
import { fallbackCategories, SHOP } from "@/lib/data";
import { useSettings } from "@/lib/useSettings";

export default function Footer() {
  const s = useSettings();
  const name = s.shopName || SHOP.name;
  const nameEn = s.shopNameEn || SHOP.nameEn;
  const phone = s.phone || SHOP.phone;
  const whatsapp = String(s.whatsapp || SHOP.whatsapp).replace(/\D/g, "");
  return (
    <footer className="bg-deep text-white mt-14 pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image src="/images/logo-transparent.png" alt="খালেস প্রোডাক্ট লোগো" width={150} height={64} className="h-16 w-auto bg-white rounded-xl px-2" />
          <p className="mt-3 text-mint text-sm leading-relaxed">
            {name} ({nameEn}) — কাঠের ঘানিতে ভাঙানো খাঁটি সরিষার তেল, মসলা গুঁড়া ও নিত্যপ্রয়োজনীয় খাঁটি পণ্য।
          </p>
          <p className="mt-2 text-sm text-mint">প্রস্তুতকারক: {s.manufacturer || SHOP.manufacturer}</p>
          <p className="mt-2 text-sm font-bold text-white">{s.tagline || SHOP.tagline}</p>
          <p className="mt-1 text-sm font-bold text-mustard">🏷️ {SHOP.wholesale}</p>
        </div>
        <nav aria-label="ক্যাটাগরি লিংক">
          <h3 className="font-bold text-lg mb-3">ক্যাটাগরি</h3>
          <ul className="space-y-2 text-mint">
            {fallbackCategories.map((c) => (
              <li key={c.slug}><Link className="hover:text-mustard" href={`/category/${c.slug}`}>{c.name}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="সাহায্য লিংক">
          <h3 className="font-bold text-lg mb-3">সাহায্য</h3>
          <ul className="space-y-2 text-mint">
            <li><Link className="hover:text-mustard" href="/track-order">অর্ডার ট্র্যাক করুন</Link></li>
            <li><Link className="hover:text-mustard" href="/my-orders">আমার অর্ডার</Link></li>
            <li><Link className="hover:text-mustard" href="/about">আমাদের সম্পর্কে</Link></li>
            <li><Link className="hover:text-mustard" href="/contact">যোগাযোগ</Link></li>
            <li><Link className="hover:text-mustard" href="/login">লগইন</Link></li>
          </ul>
        </nav>
        <div>
          <h3 className="font-bold text-lg mb-3">যোগাযোগ</h3>
          <ul className="space-y-2 text-mint">
            <li>📍 {s.address || SHOP.address}</li>
            <li>📞 <a className="hover:text-mustard" href={`tel:+88${phone.replace("-", "")}`}>{phone}</a></li>
            <li>💬 <a className="hover:text-mustard" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">WhatsApp: {phone}</a></li>
            <li>✉️ <a className="hover:text-mustard" href={`mailto:${s.email || SHOP.email}`}>{s.email || SHOP.email}</a></li>
            <li>🚚 ডেলিভারি: ঢাকায় ৳{s.deliveryDhaka ?? SHOP.deliveryDhaka}, ঢাকার বাইরে ৳{s.deliveryOutside ?? SHOP.deliveryOutside}</li>
            {s.facebook ? <li>📘 <a className="hover:text-mustard" href={s.facebook} target="_blank" rel="noreferrer">Facebook Page</a></li> : null}
            {s.instagram ? <li>📷 <a className="hover:text-mustard" href={s.instagram} target="_blank" rel="noreferrer">Instagram</a></li> : null}
            {s.youtube ? <li>▶️ <a className="hover:text-mustard" href={s.youtube} target="_blank" rel="noreferrer">YouTube</a></li> : null}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/20 text-center text-sm text-mint py-4 px-4">
        © {new Date().getFullYear()} {name} ({nameEn}) — সর্বস্বত্ব সংরক্ষিত
      </div>
    </footer>
  );
}
