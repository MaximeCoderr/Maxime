"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

const LANGUAGE_LABELS: Record<string, string> = {
  js: "JavaScript",
  jsx: "JSX",
  ts: "TypeScript",
  tsx: "TSX",
  py: "Python",
  python: "Python",
  rb: "Ruby",
  rs: "Rust",
  go: "Go",
  java: "Java",
  kt: "Kotlin",
  c: "C",
  cpp: "C++",
  cs: "C#",
  php: "PHP",
  html: "HTML",
  css: "CSS",
  scss: "SCSS",
  sql: "SQL",
  sh: "Shell",
  bash: "Bash",
  zsh: "Zsh",
  powershell: "PowerShell",
  ps1: "PowerShell",
  json: "JSON",
  yaml: "YAML",
  yml: "YAML",
  md: "Markdown",
  jsonc: "JSON",
  diff: "Diff",
  dockerfile: "Dockerfile",
  ini: "INI",
  toml: "TOML",
  swift: "Swift",
  dart: "Dart",
  r: "R",
  lua: "Lua",
  graphql: "GraphQL",
  vue: "Vue",
  svelte: "Svelte",
};

function languageFromClass(className?: string) {
  const match = /language-([\w-]+)/.exec(className || "");
  return match?.[1]?.toLowerCase();
}

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const language = languageFromClass(className);
  const label = language ? LANGUAGE_LABELS[language] ?? language : "Code";

  async function copy() {
    if (!ref.current) return;
    try {
      await navigator.clipboard.writeText(ref.current.textContent ?? "");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="code-shell">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-3.5 py-1.5">
        <span className="font-mono text-[0.66rem] font-medium uppercase tracking-[0.1em] text-[#9fb8ae]">
          {label}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 font-mono text-[0.66rem] font-medium text-[#b9cfc6] transition-colors hover:bg-white/10 hover:text-white"
          aria-label={copied ? "Copied code" : "Copy code"}
        >
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        <code ref={ref} className={className}>
          {children}
        </code>
      </pre>
    </div>
  );
}

export function Markdown({
  content,
  streaming = false,
  className,
}: {
  content: string;
  streaming?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("chat-markdown", streaming && "streaming-caret", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true }]]}
        components={{
          a: ({ href, children }) => {
            const external = !!href && /^https?:\/\//i.test(href);
            return (
              <a
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer nofollow" : undefined}
              >
                {children}
              </a>
            );
          },
          pre: ({ children }) => <>{children}</>,
          code: ({ className: codeClassName, children }) => {
            const text = String(children ?? "");
            const isBlock =
              !!languageFromClass(codeClassName) || text.includes("\n") || text.length > 160;
            if (!isBlock) {
              return <code className={codeClassName}>{children}</code>;
            }
            return <CodeBlock className={codeClassName}>{children}</CodeBlock>;
          },
          img: ({ src, alt }) => (
            // Markdown images are user content and are rendered as plain images.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={typeof src === "string" ? src : undefined} alt={alt ?? ""} loading="lazy" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
