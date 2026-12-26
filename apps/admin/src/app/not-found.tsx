import Link from "next/link";

export default function NotFound() {
  return <section className="card stack"><h1>There is no such page</h1><p><Link href="/">Go to the dashboard</Link></p></section>;
}
