"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BedDouble, CalendarDays, LayoutDashboard, Mail, UserRound, Users, Wallet } from "lucide-react";

const items = [
  ["dashboard", "Overview", LayoutDashboard],
  ["rooms", "Rooms", BedDouble],
  ["bookings", "Bookings", CalendarDays],
  ["payments", "Payments", Wallet],
  ["enquiries", "Enquiries", Mail],
  ["users", "Registered guests", Users],
  ["account", "Account", UserRound],
];

export default function AdminNav() {
  const path = usePathname();
  return <nav aria-label="Staff navigation" className="admin-nav">
    {items.map(([slug, label, Icon]) => <Link key={slug} href={"/admin/" + slug} aria-current={path === "/admin/" + slug ? "page" : undefined}><Icon size={18} />{label}</Link>)}
  </nav>;
}
