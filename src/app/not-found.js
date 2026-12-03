import Link from "next/link";

export default function NotFound() {
  return <main className="section shell form-stack">
    <h1>Page unavailable</h1>
    <p>Check the link or return to the hotel homepage.</p>
    <Link className="button button-dark form-button" href="/">Return home</Link>
  </main>;
}
