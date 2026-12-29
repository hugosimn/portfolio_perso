export type CodeLang = 'python' | 'rust' | 'sql' | 'ts';

const KEYWORDS: Record<CodeLang, RegExp> = {
  python: /\b(async|await|def|class|return|from|import|for|in|if|else|elif|try|except|with|as|True|False|None|raise|yield)\b/g,
  rust: /\b(pub|fn|async|await|let|mut|struct|enum|impl|match|return|if|else|for|in|while|use|Ok|Err|Some|None|Result|where|move|const|ref)\b/g,
  sql: /\b(SELECT|FROM|WHERE|JOIN|LEFT|ON|WITH|AS|ORDER|BY|GROUP|LIMIT|DESC|ASC|AND|OR|INSERT|INTO|VALUES|CONFLICT|DO|UPDATE|SET|CREATE|INDEX|USING|EXPLAIN|ANALYZE|COUNT|LIKE|DISTINCT|SHOW|TABLES)\b/gi,
  ts: /\b(export|import|from|const|let|function|return|async|await|type|interface|if|else|for|of|new|true|false|null|undefined|try|catch|as)\b/g,
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Zero-dep safe syntax highlighter: escapes HTML first, then wraps tokens via placeholders. */
export function highlightCode(source: string, lang: CodeLang): string {
  const tokens: string[] = [];
  // Encode index with non-digit control markers so later keyword/number regexes never touch placeholders.
  const encode = (n: number) =>
    String(n)
      .split('')
      .map((d) => String.fromCharCode(97 + Number(d)))
      .join('');
  const decode = (s: string) =>
    Number(
      s
        .split('')
        .map((ch) => String(ch.charCodeAt(0) - 97))
        .join(''),
    );
  const stash = (cls: string, text: string): string => {
    const idx = tokens.push(`<span class="tok-${cls}">${text}</span>`) - 1;
    return `\u0001${encode(idx)}\u0002`;
  };

  let out = escapeHtml(source);

  // Comments
  if (lang === 'python') {
    out = out.replace(/#[^\n]*/g, (m) => stash('com', m));
  } else if (lang === 'sql') {
    out = out.replace(/--[^\n]*/g, (m) => stash('com', m));
  } else {
    out = out.replace(/\/\/[^\n]*/g, (m) => stash('com', m));
  }

  // Strings (handles escaped &quot; containing HTML entities like &lt; / &gt;)
  out = out.replace(/('(?:\\.|[^'\\])*'|&quot;(?:\\.|(?!&quot;)[\s\S])*?&quot;|`[^`]*`)/g, (m) =>
    stash('str', m),
  );

  // Keywords
  out = out.replace(KEYWORDS[lang], (m) => stash('kw', m));

  // Numbers
  out = out.replace(/\b(\d+(?:\.\d+)?)\b/g, (m) => stash('num', m));

  // Restore tokens
  return out.replace(/\u0001([a-j]+)\u0002/g, (_, code) => tokens[decode(code)] ?? '');
}
