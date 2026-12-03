import GuestAccountPage from "@/components/GuestAccountPage";

export const metadata = { title: "Guest Sign-in", robots: { index: false } };

export default async function LoginPage({ searchParams }) {
  const { next } = await searchParams;
  return <GuestAccountPage next={next} />;
}
