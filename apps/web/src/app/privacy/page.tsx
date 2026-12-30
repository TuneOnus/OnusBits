import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ai } from "@/config/ai";
import { brand } from "@/config/brand";
import { support } from "@/config/support";
import { hasBackend } from "@/shared/server/backend";
import { getCourse } from "@/features/course/server";
import { Header } from "@/shared/Header";

export const metadata: Metadata = { title: "Privacy", description: `What ${brand.name} keeps, where, and what leaves your browser.` };

// Says only what is true for this server, so it follows the settings: accounts and the AI may be off.
export default async function Page() {
  await connection();
  const accounts = hasBackend();
  const withAi = ai.key() !== "";
  const course = await getCourse(); // the tutor is on its lessons
  return (
    <>
      <Header />
      <main className="page legal">
        <div>
          <h1>Privacy</h1>
          <p>
            This page is about the {brand.name} website by {brand.parent}. In short: your practice stays in your browser
            {accounts ? ", unless you sign in" : ""}. No ads, and we only count visits.
          </p>
          <p className="muted">Last updated: {brand.legalDate}</p>
        </div>
        <section>
          <h2>What stays in your browser</h2>
          <p>Your scores, reports with your answers and code, resumes, bookmarks, notes and settings are saved in this browser, on this device. {!accounts && "We can't see what is saved there. "}Anyone who uses the same browser profile can.</p>
          <p>Your code runs in your browser too, never on our server.</p>
        </section>
        <section>
          <h2>What is sent to our server</h2>
          <p>During a round, what you write or say, as text, and your work so far go to our server, which answers with the next question or the result. In an interview about your resume, that includes the parts of the resume it asks about. {withAi ? "Our server doesn't save this." : "A fixed script answers. Our server doesn't save any of this."}</p>
          <p>Like every website, ours receives your network address. We use it for a few minutes to stop misuse. Cloudflare delivers the site for us and handles it too.</p>
          <p>Cloudflare also adds a small script, Web Analytics, that counts page visits and measures how fast pages load. It doesn&apos;t receive your answers or code.</p>
        </section>
        {accounts && (
          <section>
            <h2>Your account</h2>
            <p>An account is a username and a password, with no email address. We keep the password only in a form that can&apos;t be read back. While you are signed in, your scores and reports, with your answers and code, are saved to the account. Your resumes, reports on them, bookmarks and notes are not.</p>
            <p>One cookie keeps you signed in. You can delete the account, and everything saved in it, on the <Link href="/account">account page</Link>.</p>
          </section>
        )}
        {withAi && (
          <section>
            <h2>The AI interviewer</h2>
            <p>If you use it, the conversation and your work go to {ai.provider === "claude" ? "Anthropic" : "Google"}, which writes the answers. {ai.freeTier && "This runs on Google's free tier, so Google may use what is sent to improve its products, and people there may read it. "}Leave out private details. We ask before a resume is sent.</p>
          </section>
        )}
        {course && (
          <section>
            <h2>The lesson tutor</h2>
            <p>On a course lesson you can ask a tutor with your own Gemini key. The key is saved in this browser only; we never receive it. Your questions and the lesson go straight from your browser to Google, under your key and Google&apos;s terms. If your key is on Google&apos;s free plan, Google may use what is sent to improve its products, and people there may read it. Leave out private details.</p>
          </section>
        )}
        {support && (
          <section>
            <h2>The support chat</h2>
            <p>If you start a chat on the <Link href="/support">help page</Link>, your messages go to OnusSync, the support service of {brand.parent}, and people from our team read and answer them. OnusSync keeps the chat so that we can reply. It doesn&apos;t receive your scores, code or resumes unless you write them there.</p>
            <p>This browser keeps a key that opens your chat again. &quot;End chat on this device&quot; removes it. To have a chat deleted, write to us.</p>
          </section>
        )}
        <section>
          <h2>Speaking and listening</h2>
          <p>If you press Speak, your browser asks for the microphone and turns your speech into text. Chrome uses Google for this. We never receive the sound. You can always type instead.</p>
        </section>
        <section>
          <h2>Delete it</h2>
          <p>To remove what is saved in the browser, clear the data of this website in your browser&apos;s settings.</p>
        </section>
        <section>
          <h2>Age</h2>
          <p>{brand.name} is made for people aged 13 and over.</p>
        </section>
        <section>
          <h2>Questions</h2>
          <p>Write to <a href={`mailto:${brand.email}`}>{brand.email}</a>. If this page changes, the date at the top changes too.</p>
        </section>
      </main>
    </>
  );
}
