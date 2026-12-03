import { redirect } from "next/navigation";
import AdminNav from "@/components/AdminNav";
import AdminNotifications from "@/components/AdminNotifications";
import Brand from "@/components/Brand";
import { adminSession } from "@/lib/auth";

export const metadata = { robots: { index: false } };

export default async function StaffLayout({ children }) {
  if (!await adminSession()) redirect("/admin/login");
  return <>
    <header className="site-header"><div className="shell nav-wrap admin-header"><Brand />
      <div className="admin-header-actions">
        <AdminNotifications />
        <form action="/api/admin/logout" method="post"><button className="button button-light">Sign out</button></form>
      </div>
    </div></header>
    <div className="shell admin-layout"><AdminNav /><main className="admin-main">{children}</main></div>
  </>;
}
