import Link from "next/link";

export default function Brand() {
  return (
    <Link href="/" className="brand" aria-label="The Grand Hotel Chaman home">
      <span className="brand-mark" aria-hidden />
      <span><strong>The Grand Hotel Chaman</strong><small>BASTI, UTTAR PRADESH</small></span>
    </Link>
  );
}
