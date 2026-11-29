"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type UIEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { Maximize2, Minimize2 } from "lucide-react";

import { cn } from "@/lib/utils";

const PYTHON_KEYWORDS = new Set([
  "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del", "elif",
  "else", "except", "False", "finally", "for", "from", "global", "if", "import", "in", "is",
  "lambda", "None", "nonlocal", "not", "or", "pass", "raise", "return", "True", "try", "while",
  "with", "yield",
]);

const JS_KEYWORDS = new Set([
  "async", "await", "break", "case", "catch", "class", "const", "continue", "default", "delete",
  "do", "else", "export", "extends", "false", "finally", "for", "from", "function", "if", "import",
  "in", "instanceof", "let", "new", "null", "of", "return", "static", "super", "switch", "this",
  "throw", "true", "try", "typeof", "undefined", "var", "void", "while", "yield",
]);

const BUILTINS = new Set([
  "print", "len", "range", "str", "int", "float", "bool", "list", "dict", "set", "tuple", "open",
  "input", "enumerate", "zip", "sum", "min", "max", "sorted", "abs", "round", "type", "isinstance",
  "super", "self", "console", "log", "map", "filter", "reduce", "push", "JSON", "Math", "Object",
  "Array", "Promise", "fetch",
]);

/** Language family decides which keyword list colours the words. */
function keywordsFor(language: string) {
  const name = language.toLowerCase();
  return name.startsWith("python") ? PYTHON_KEYWORDS : name.startsWith("java") ? JS_KEYWORDS : PYTHON_KEYWORDS;
}

/**
 * A small tokenizer — comments, strings (including triple-quoted), numbers and
 * keywords. It returns nodes rather than HTML so user code is never parsed as
 * markup.
 */
function highlight(code: string, language: string): ReactNode[] {
  const keywords = keywordsFor(language);
  const token =
    /(#[^\n]*|\/\/[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?''')|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/g;
  const nodes: ReactNode[] = [];
  let last = 0;
  let key = 0;
  let match: RegExpExecArray | null;

  while ((match = token.exec(code)) !== null) {
    if (match.index > last) nodes.push(code.slice(last, match.index));
    const [text, comment, triple, single, number, word] = match;
    const className = comment
      ? "tok-comment"
      : triple || single
        ? "tok-string"
        : number
          ? "tok-number"
          : word
            ? keywords.has(word)
              ? "tok-keyword"
              : BUILTINS.has(word)
                ? "tok-builtin"
                : null
            : null;
    nodes.push(
      className ? (
        <span key={key++} className={className}>
          {text}
        </span>
      ) : (
        text
      ),
    );
    last = match.index + text.length;
  }

  nodes.push(code.slice(last));
  return nodes;
}

const EXTENSIONS: Record<string, string> = {
  python: "py",
  javascript: "js",
  typescript: "ts",
  sql: "sql",
  java: "java",
  ruby: "rb",
  go: "go",
  rust: "rs",
  html: "html",
  css: "css",
  bash: "sh",
  shell: "sh",
};

/**
 * A VS Code-shaped editor: a tab strip, a fixed line-number gutter, syntax
 * colours under a transparent textarea, and a status line. The textarea and the
 * highlighted layer share exact typography so the caret sits on the coloured
 * glyphs; the textarea is the only thing that takes input, so copy, undo and
 * selection keep working natively.
 */
export function CodeEditor({
  value,
  onChange,
  disabled = false,
  ariaLabel,
  language = "python",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  ariaLabel: string;
  language?: string;
  className?: string;
}) {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [expanded, setExpanded] = useState(false);

  // Full screen is escaped, not just clicked: Escape closes it, and the page
  // behind stops scrolling so the editor is the only thing that moves.
  useEffect(() => {
    if (!expanded) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    textareaRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [expanded]);

  const lines = useMemo(() => value.split("\n"), [value]);
  const highlighted = useMemo(() => highlight(value, language), [value, language]);
  const filename = `solution.${EXTENSIONS[language.toLowerCase()] ?? "txt"}`;

  function syncScroll(event: UIEvent<HTMLTextAreaElement>) {
    const textarea = event.currentTarget;
    if (preRef.current) {
      preRef.current.scrollTop = textarea.scrollTop;
      preRef.current.scrollLeft = textarea.scrollLeft;
    }
    if (gutterRef.current) gutterRef.current.scrollTop = textarea.scrollTop;
  }

  function readCursor() {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const before = textarea.value.slice(0, textarea.selectionStart);
    const line = before.split("\n").length;
    setCursor({ line, col: before.length - before.lastIndexOf("\n") });
  }

  return (
    <div
      className={cn(
        "code-editor flex flex-col overflow-hidden",
        expanded ? "fixed inset-0 z-50" : "h-[26rem] rounded-[6px] border border-border",
        !expanded && disabled && "opacity-60",
        className,
      )}
    >
      {/* Tab strip: the file only — the language lives in the status line, the
          way the editor this borrows from does it. */}
      <div className="flex shrink-0 items-center gap-2 border-b border-white/10 bg-[#252526] px-3 py-1.5 text-[0.7rem] text-[#cccccc]">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-[#519aba]" />
        {filename}
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-pressed={expanded}
          aria-label={expanded ? "Close full-screen editor" : "Open the editor full screen"}
          title={expanded ? "Close full-screen editor (Esc)" : "Open the editor full screen"}
          className="ml-auto inline-flex size-8 items-center justify-center rounded-[3px] text-[#9d9d9d] transition-colors hover:bg-white/10 hover:text-white"
        >
          {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </button>
      </div>

      <div className="flex min-h-0 flex-1">
        <div
          ref={gutterRef}
          aria-hidden="true"
          data-slot="code-gutter"
          className="shrink-0 overflow-hidden border-r border-white/10 py-3 pr-2.5 pl-3 text-right font-mono text-[0.78rem] leading-[1.6] text-[#858585] tabular-nums select-none"
        >
          {lines.map((_, index) => (
            <div key={index}>{index + 1}</div>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          <pre
            ref={preRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 m-0 overflow-hidden px-3 py-3 font-mono text-[0.78rem] leading-[1.6] whitespace-pre select-none"
          >
            <code>{highlighted}</code>
          </pre>
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onScroll={syncScroll}
            onSelect={readCursor}
            onClick={readCursor as unknown as (event: MouseEvent<HTMLTextAreaElement>) => void}
            onKeyUp={readCursor as unknown as (event: KeyboardEvent<HTMLTextAreaElement>) => void}
            disabled={disabled}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-label={ariaLabel}
            className="absolute inset-0 size-full resize-none overflow-auto border-0 bg-transparent px-3 py-3 font-mono text-[0.78rem] leading-[1.6] whitespace-pre text-transparent caret-[#aeafad]"
          />
        </div>
      </div>

      {/* Status line — the small tell that this is an editor, not a field. */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#007acc] px-3 py-1 text-[0.7rem] font-medium text-white">
        <span className="tabular-nums">
          Ln {cursor.line}, Col {cursor.col}
        </span>
        <span>
          {language} · UTF-8 · spaces: 4
        </span>
      </div>
    </div>
  );
}
