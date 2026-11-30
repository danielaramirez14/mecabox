"use client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

/** Normaliza las fórmulas que escribe la IA para que KaTeX las dibuje bien. */
function normalizar(md: string) {
  return (
    md
      // \[ ... \]  y  \( ... \)  →  $$ ... $$  y  $ ... $
      .replace(/\\\[([\s\S]+?)\\\]/g, (_, f) => `\n\n$$\n${f.trim()}\n$$\n\n`)
      .replace(/\\\(([\s\S]+?)\\\)/g, (_, f) => `$${f.trim()}$`)
      // Cierre mal escrito en fórmulas de bloque: "$$ ... $|" o "$$ ... $"
      .replace(/^\$\$([^$\n]+?)\$\|?\s*$/gm, (_, f) => `$$${f}$$`)
      // Fórmulas de bloque en su propia línea
      .replace(/\$\$([\s\S]+?)\$\$/g, (_, f) => `\n\n$$\n${f.trim()}\n$$\n\n`)
  );
}

export function Markdown({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div className={`prosa ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}>
        {normalizar(children ?? "")}
      </ReactMarkdown>
    </div>
  );
}
