import GuestAccountPage from "@/components/GuestAccountPage";

export const metadata = { title: "Create a Guest Account", robots: { index: false } };

export default async function RegisterPage({ searchParams }) {
  const { next } = await searchParams;
  return <GuestAccountPage next={next} register />;
}
