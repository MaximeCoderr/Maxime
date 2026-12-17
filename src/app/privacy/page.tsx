import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How LifePilot AI collects, uses, stores, and deletes your data — in plain language.",
};

const UPDATED = "December 14, 2026";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-xl tracking-tight sm:text-2xl">{title}</h2>
      <div className="mt-2.5 space-y-3 text-[0.9rem] leading-relaxed text-[var(--muted)]">
        {children}
      </div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-[var(--background)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/70 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <Brand href="/" />
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-[0.75rem] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]"
            >
              <ArrowLeft className="size-3.5" /> Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
          Privacy
        </p>
        <h1 className="mt-2 font-display text-[2.4rem] leading-[1.05] tracking-tight sm:text-[3rem]">
          Your data, in plain language.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
          Last updated {UPDATED}. This policy describes how {APP_NAME} handles your information.
          It is a clear starting template, not legal advice; have counsel review it before a public
          commercial launch.
        </p>

        <div className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft">
          <h2 className="text-sm font-semibold">The short version</h2>
          <ul className="mt-2 grid gap-2 text-[0.85rem] leading-relaxed text-[var(--muted)]">
            <li>• We store the account identifier and email your sign-in provider gives us.</li>
            <li>• Your conversations, preferences, and uploaded images are tied to your account.</li>
            <li>• Messages are sent to the AI provider you configure so it can answer.</li>
            <li>• We never sell your data or use it for advertising.</li>
            <li>• You can export or permanently delete everything from Settings.</li>
          </ul>
        </div>

        <Section title="What we collect">
          <p>
            <strong className="font-semibold text-[var(--foreground)]">Account details.</strong>{" "}
            When you sign in, our authentication provider shares a user identifier, email address,
            and optional name or profile image. We store a profile record linked to that identifier.
          </p>
          <p>
            <strong className="font-semibold text-[var(--foreground)]">Your content.</strong>{" "}
            Messages you send, assistant replies, conversation titles and modes, feedback ratings,
            custom instructions, preferences, and images you attach. Images are stored privately in
            our database and served only to your signed-in account.
          </p>
          <p>
            <strong className="font-semibold text-[var(--foreground)]">Usage data.</strong>{" "}
            Token counts, estimated cost, rate-limit counters, and coarse analytics events (such as
            a conversation being created) used to operate and improve the service. We do not build
            advertising profiles.
          </p>
          <p>
            <strong className="font-semibold text-[var(--foreground)]">Technical data.</strong>{" "}
            Standard server logs may include IP address, browser type, and request timestamps for
            security and reliability. Logs are retained for a short operational period.
          </p>
        </Section>

        <Section title="How your messages are used">
          <p>
            To generate a reply, the text of your current request plus recent conversation context
            (and your preferences, where relevant) is sent to the AI provider configured for this
            deployment — for example Google Gemini, OpenAI, Anthropic, OpenRouter, or a local
            Ollama server. Their handling of that data is governed by their own terms and privacy
            policies. The operator of this deployment controls which provider is used.
          </p>
          <p>
            In demo mode, no message leaves this server: replies are generated locally from
            pre-written samples. Demo mode is clearly labeled throughout the app.
          </p>
          <p>
            We do not use your conversations to train models. We do not sell your data. We do not
            share it with third parties except the AI provider needed to answer, our hosting and
            database providers, and the authentication provider — or where required by law.
          </p>
        </Section>

        <Section title="Cookies and local storage">
          <p>
            Sign-in uses essential cookies from our authentication provider. A small local-storage
            value remembers your theme preference. We do not use advertising or cross-site tracking
            cookies.
          </p>
        </Section>

        <Section title="Retention and deletion">
          <p>
            Conversations and images remain until you delete them or delete your account. Deleting
            a conversation removes its messages; deleting your account removes your profile,
            conversations, messages, images, feedback, usage records, and rate-limit entries from
            our active database, and we attempt to delete the authentication account as well.
          </p>
          <p>
            Backups and logs may persist for a limited operational window before rotation. You can
            export a machine-readable copy of your data at any time from Settings → Export my data.
          </p>
        </Section>

        <Section title="Security">
          <p>
            We use HTTPS in production, scoped database access, authentication on every private
            route, per-user ownership checks, rate limits, and upload validation. No system is
            perfectly secure; please avoid sending sensitive identifiers you do not need to share.
            Never send passwords, one-time codes, full card numbers, or government ID numbers.
          </p>
        </Section>

        <Section title="Children">
          <p>
            The service is not directed to children under 13 (or the minimum age in your
            jurisdiction). Do not create an account for a child without appropriate consent.
          </p>
        </Section>

        <Section title="Your choices">
          <p>
            You can change your name, language, goals, and custom instructions in Settings. You can
            delete individual conversations from the sidebar. You can export or delete your entire
            account in Settings → Your data. Depending on your location, you may also have rights to
            access, correct, or restrict processing; contact the operator of this deployment to
            exercise them.
          </p>
        </Section>

        <Section title="Changes and contact">
          <p>
            If this policy changes materially, we will update the date above and, where
            appropriate, notify you in the app. For privacy questions, contact the operator of this
            deployment through the support address they publish.
          </p>
        </Section>

        <p className="mt-10 border-t border-[var(--border)] pt-5 text-[0.72rem] leading-relaxed text-[var(--muted)]">
          See also the{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-[var(--foreground)]">
            Terms of Service
          </Link>
          . {APP_NAME} provides general information, not medical, legal, or financial advice.
        </p>
      </main>
    </div>
  );
}
