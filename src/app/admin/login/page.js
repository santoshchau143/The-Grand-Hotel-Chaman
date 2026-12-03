import { redirect } from "next/navigation";
import AdminLogin from "@/components/AdminLogin";
import Brand from "@/components/Brand";
import { adminSession } from "@/lib/auth";

export const metadata = { title: "Staff Sign-in", robots: { index: false } };

export default async function LoginPage() {
  if (await adminSession()) redirect("/admin/dashboard");
  return <main className="login-layout">
    <div className="login-content">
      <Brand />
      <h1>Staff sign-in</h1>
      <AdminLogin />
    </div>
  </main>;
}
