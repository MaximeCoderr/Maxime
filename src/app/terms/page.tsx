import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that apply when you use LifePilot AI.",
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

export default function TermsPage() {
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
          Terms
        </p>
        <h1 className="mt-2 font-display text-[2.4rem] leading-[1.05] tracking-tight sm:text-[3rem]">
          The rules of the road.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
          Last updated {UPDATED}. By using {APP_NAME}, you agree to these terms. This is a clear
          starting template, not legal advice; have counsel review it before a public commercial
          launch.
        </p>

        <Section title="1. What LifePilot is">
          <p>
            {APP_NAME} is a general-purpose AI assistant for coding, cooking, earning, daily life,
            and guided movement or relaxation. It can produce text, code, plans, recipes, and
            timer-guided routines. It is an informational tool, not a licensed professional.
          </p>
        </Section>

        <Section title="2. Not professional advice">
          <p>
            <strong className="font-semibold text-[var(--foreground)]">Not medical advice.</strong>{" "}
            Movement and relaxation sessions are general guidance. Stop if you feel pain, dizziness,
            or shortness of breath. Consult a qualified professional before starting a new exercise
            program, especially if you are pregnant, injured, or managing a health condition.
          </p>
          <p>
            <strong className="font-semibold text-[var(--foreground)]">Not financial advice.</strong>{" "}
            Income ideas, pricing suggestions, and budgeting help are educational. Verify important
            decisions with a qualified financial professional and never share account credentials,
            card numbers, or one-time codes.
          </p>
          <p>
            <strong className="font-semibold text-[var(--foreground)]">Not legal advice.</strong>{" "}
            Templates, letters, and policy drafts must be reviewed by a qualified professional
            before you rely on them.
          </p>
          <p>
            <strong className="font-semibold text-[var(--foreground)]">Code is not guaranteed.</strong>{" "}
            AI-generated code can be wrong or insecure. Review, test, and scan it before production
            use. You are responsible for what you deploy.
          </p>
        </Section>

        <Section title="3. Your account">
          <p>
            You must sign in through our authentication provider and keep access to your account
            secure. You are responsible for activity under your account. Provide accurate
            information and be old enough to form a binding contract in your jurisdiction.
          </p>
        </Section>

        <Section title="4. Acceptable use">
          <p>You agree not to use {APP_NAME} to:</p>
          <ul className="grid gap-1.5 pl-1">
            <li>• Break the law or infringe anyone&apos;s rights.</li>
            <li>• Harm yourself or others, or seek instructions for weapons, malware, or worse.</li>
            <li>• Harass, threaten, or discriminate against people.</li>
            <li>• Generate sexual content involving minors, or non-consensual intimate content.</li>
            <li>• Circumvent safety systems, rate limits, or access controls.</li>
            <li>• Scrape, overload, reverse engineer, or disrupt the service.</li>
            <li>• Upload malware or content you do not have the right to share.</li>
          </ul>
          <p>
            We may suspend or remove access for violations, for security reasons, or to comply with
            law.
          </p>
        </Section>

        <Section title="5. AI limits and your judgment">
          <p>
            AI output can be inaccurate, incomplete, biased, or outdated. It may confidently state
            something false. You are responsible for checking facts, measurements, allergens, food
            safety, code, and money decisions. In demo mode, replies are pre-written samples and do
            not reflect a live model. When a local model is running, replies are generated on your
            own computer.
          </p>
          <p>
            Do not include sensitive personal data you do not need to share. Avoid passwords, API
            keys, one-time codes, full payment details, and government identifiers.
          </p>
        </Section>

        <Section title="6. Your content">
          <p>
            You keep ownership of the content you submit. You grant us the limited license needed to
            store it, display it back to you, and send the relevant parts to the configured AI
            provider so it can answer. You confirm you have the rights needed to submit it.
          </p>
          <p>
            Assistant replies are generated for you; you may use them, subject to the limits above
            and any provider terms that apply to the deployment.
          </p>
        </Section>

        <Section title="7. Availability and changes">
          <p>
            The service is provided &quot;as is&quot; and may change, pause, or stop. We do not
            guarantee uptime, specific models, or that any feature will remain free. We may update
            these terms; material changes will be reflected by the date above. Continued use after
            changes means acceptance.
          </p>
        </Section>

        <Section title="8. Limitation of liability">
          <p>
            To the maximum extent permitted by law, {APP_NAME} and its operators are not liable for
            indirect, incidental, special, consequential, or punitive damages, or for lost profits,
            data, or goodwill, arising from your use of the service. Nothing here limits liability
            that cannot be limited by law.
          </p>
        </Section>

        <Section title="9. Ending your use">
          <p>
            You can stop at any time and delete your account in Settings → Your data. We may suspend
            or terminate access for violations of these terms or to protect the service or others.
          </p>
        </Section>

        <Section title="10. Contact">
          <p>
            For questions about these terms, contact the operator of this deployment through the
            support address they publish. See also the{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-[var(--foreground)]">
              Privacy Policy
            </Link>
            .
          </p>
        </Section>

        <p className="mt-10 border-t border-[var(--border)] pt-5 text-[0.72rem] leading-relaxed text-[var(--muted)]">
          {APP_NAME} provides general information. Always consult a qualified professional for
          medical, financial, or legal decisions.
        </p>
      </main>
    </div>
  );
}
