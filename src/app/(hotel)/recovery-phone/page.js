import Link from "next/link";
import PageIntro from "@/components/PageIntro";
import RecoveryForm from "@/components/RecoveryForm";
import SignInPhoneForm from "@/components/SignInPhoneForm";
import { guestPage } from "@/lib/guests";
import { recoveryChannels } from "@/lib/otp-delivery";
import Guest from "@/models/Guest";

export const metadata = { title: "Account Phone", robots: { index: false } };

export default async function RecoveryPhonePage() {
  const { id } = await guestPage("/recovery-phone");
  const channels = recoveryChannels();
  const account = await Guest.findById(id).select("phone recoveryPhone").lean();
  const lastFour = account?.recoveryPhone?.slice(-4);
  return <>
    <PageIntro title="Account phone">Manage the mobile number you use to sign in or recover your password.</PageIntro>
    <section className="section"><div className="shell guest-auth form-stack">
      <div className="panel form-stack">
        <h2>Sign-in number</h2>
        <p>Use this number or your account email to sign in.</p>
        <SignInPhoneForm initialPhone={account?.phone} endpoint="/api/guest/sign-in-phone" />
      </div>
      <div className="panel form-stack">
        <h2>SMS recovery</h2>
        {lastFour
          ? <p className="notice success">The mobile number ending in {lastFour} is verified.</p>
          : channels.sms
            ? <RecoveryForm initialPhone={account?.phone} />
            : <p className="notice">SMS verification is currently unavailable.</p>}
      </div>
      <Link className="text-link" href="/my-bookings">Back to my bookings</Link>
    </div></section>
  </>;
}
