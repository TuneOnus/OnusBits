import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { support } from "@/config/support";
import { SupportChat } from "@/features/support";
import { Header } from "@/shared/Header";

export const metadata: Metadata = { title: "Help", description: `Ask the ${brand.name} team a question.` };

export default function Page() {
  if (!support) notFound();
  return (
    <>
      <Header />
      <main className="page legal">
        <div>
          <h1>Help</h1>
          <p>Something broken, unclear or missing? Write to us in a chat here, or by email.</p>
        </div>
        <section>
          <h2>Chat with us</h2>
          <SupportChat {...support} />
        </section>
        <section>
          <h2>Email</h2>
          <p>Write to <a href={`mailto:${brand.email}`}>{brand.email}</a>. What happens to your data is on the <Link href="/privacy">privacy page</Link>.</p>
        </section>
      </main>
    </>
  );
}
