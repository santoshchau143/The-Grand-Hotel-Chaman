import Link from "next/link";
import PageIntro from "@/components/PageIntro";
import PasswordResetForm from "@/components/PasswordResetForm";
import { accountLink } from "@/lib/guest-paths";
import { recoveryChannels } from "@/lib/otp-delivery";

export const metadata = { title: "Forgot Password", robots: { index: false } };

export default async function ForgotPasswordPage({ searchParams }) {
  const { next } = await searchParams;
  const channels = recoveryChannels();
  const loginHref = accountLink("/login", next);
  return <>
    <PageIntro title="Reset your password">Use an account recovery code to choose a new password.</PageIntro>
    <section className="section"><div className="shell panel guest-auth form-stack">
      <PasswordResetForm channels={channels} loginHref={loginHref} />
      {!channels.email && !channels.sms && <p className="muted">If you haven’t saved a backup code, contact reception for help.</p>}
      <Link className="text-link" href={loginHref}>Back to sign-in</Link>
    </div></section>
  </>;
}
