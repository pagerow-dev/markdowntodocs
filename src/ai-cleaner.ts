const CODE_SEGMENT_REGEX = /(^[ \t]*```[\s\S]*?^[ \t]*```|^[ \t]*~~~[\s\S]*?^[ \t]*~~~|``[^`\n]+``|`[^`\n]+`)/gm;

function formatSandboxAttachment(label: string, rawPath: string): string {
  let name = rawPath.split(/[?#]/)[0].split('/').filter(Boolean).pop() || '';
  try {
    name = decodeURIComponent(name);
  } catch {
    /* keep raw name */
  }
  let clean = label.replace(/\*\*/g, '').replace(/`/g, '').trim();
  if (name && clean.toLowerCase().startsWith(name.toLowerCase())) {
    clean = clean.slice(name.length).replace(/^[\s\-—–:]+/, '').trim();
  }
  if (!name) return clean;
  if (!clean || clean === name) return `\`${name}\``;
  return `**${clean}** (\`${name}\`)`;
}

function escapeTableCell(cell: string): string {
  let c = cell.trim();
  if (c.length >= 2 && c.startsWith('"') && c.endsWith('"')) {
    c = c.slice(1, -1).replace(/""/g, '"');
  }
  return c.replace(/\r?\n/g, '<br>').replace(/\|/g, '\\|');
}

export function rowsToMarkdownTable(rows: string[][]): string {
  const width = Math.max(...rows.map((r) => r.length));
  const norm = rows.map((r) => {
    const cells = r.map(escapeTableCell);
    while (cells.length < width) cells.push('');
    return `| ${cells.join(' | ')} |`;
  });
  const sep = `| ${Array(width).fill('---').join(' | ')} |`;
  return [norm[0], sep, ...norm.slice(1)].join('\n');
}

/** Converts blocks of 2+ consecutive tab-separated lines (Excel / Gemini table copy) to Markdown tables. Fenced code is skipped. */
export function convertTsvTables(text: string): string {
  const lines = text.split('\n');
  const out: string[] = [];
  let inFence = false;
  let i = 0;
  const tabs = (l: string): number => (l.match(/\t/g) || []).length;
  while (i < lines.length) {
    const line = lines[i];
    if (/^[ \t]*(```|~~~)/.test(line)) {
      inFence = !inFence;
      out.push(line);
      i++;
      continue;
    }
    const n = inFence ? 0 : tabs(line.replace(/\r$/, ''));
    if (n >= 1 && line.trim() !== '') {
      let j = i;
      while (j < lines.length && tabs(lines[j].replace(/\r$/, '')) === n && lines[j].trim() !== '') j++;
      if (j - i >= 2) {
        const rows = lines.slice(i, j).map((l) => l.replace(/\r$/, '').split('\t'));
        out.push(rowsToMarkdownTable(rows));
        i = j;
        continue;
      }
    }
    out.push(line);
    i++;
  }
  return out.join('\n');
}

/** Converts a clipboard text/html fragment that consists solely of a <table> into a Markdown table; otherwise returns null. */
export function htmlTableToMarkdown(html: string): string | null {
  if (typeof DOMParser === 'undefined' || !/<table[\s>]/i.test(html)) return null;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const tables = doc.querySelectorAll('table');
  if (tables.length !== 1) return null;
  const table = tables[0];
  const clone = doc.body.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('table').forEach((t) => t.remove());
  if ((clone.textContent || '').replace(/\s+/g, '') !== '') return null;
  const rows = Array.from(table.querySelectorAll('tr')).map((tr) =>
    Array.from(tr.querySelectorAll('th,td')).map((c) => (c.textContent || '').replace(/\s+/g, ' ').trim())
  );
  if (rows.length === 0 || rows.every((r) => r.length === 0)) return null;
  return rowsToMarkdownTable(rows.filter((r) => r.length > 0));
}

/**
 * Converts ChatGPT HTML containing file chips (<a href="sandbox:..."> / "file-...") to text with
 * Markdown links, separating adjacent child elements with spaces. Returns null when no chips exist.
 */
export function htmlFileChipsToMarkdown(html: string): string | null {
  if (typeof DOMParser === 'undefined') return null;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const anchors = Array.from(doc.querySelectorAll('a[href^="sandbox:"], a[href^="file-"]'));
  if (anchors.length === 0) return null;
  for (const a of anchors) {
    const parts: string[] = [];
    const walk = (n: Node): void => {
      if (n.nodeType === 3) {
        parts.push(n.textContent || '');
      } else {
        n.childNodes.forEach(walk);
        parts.push(' ');
      }
    };
    a.childNodes.forEach(walk);
    const label = parts.join('').replace(/\s+/g, ' ').trim();
    const href = a.getAttribute('href') || '';
    const target = href.startsWith('sandbox:') ? href : `sandbox:/${href}`;
    a.replaceWith(doc.createTextNode(`[${label}](${target})`));
  }
  doc.querySelectorAll('p,div,li,br,h1,h2,h3,h4,h5,h6,tr').forEach((el) => el.append('\n'));
  return (doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
}

const VOID_HTML_TAGS = new Set(['br', 'hr', 'img']);
const ALLOWED_HTML_TAGS = new Set([
  'a', 'br', 'hr', 'img', 'sub', 'sup', 'mark', 'b', 'i', 'u', 'em', 'strong', 'kbd', 's', 'del', 'ins',
  'small', 'span', 'div', 'p', 'details', 'summary',
]);

/** Escapes bare, unclosed, or invalid HTML tags so they cannot swallow the rest of the document. */
export function escapeUnsafeHtmlTags(text: string): string {
  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)(?=[\s/>])([^<>]*)>/g;
  const tags: { start: number; end: number; closing: boolean; name: string; bad: boolean }[] = [];
  for (const m of text.matchAll(tagRe)) {
    const closing = m[1] === '/';
    const name = m[2].toLowerCase();
    const attrs = m[3];
    let bad = !ALLOWED_HTML_TAGS.has(name);
    if (!bad && !closing) {
      if (name === 'a' && !/\bhref\s*=\s*(?:"(?!\s*javascript:)[^"]+"|'(?!\s*javascript:)[^']+')/i.test(attrs)) bad = true;
      if (name === 'img' && !/\bsrc\s*=\s*["'][^"']+["']/i.test(attrs)) bad = true;
    }
    tags.push({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length, closing, name, bad });
  }
  const stack: number[] = [];
  tags.forEach((t, idx) => {
    if (t.bad) return;
    if (VOID_HTML_TAGS.has(t.name)) return;
    if (!t.closing) {
      stack.push(idx);
      return;
    }
    let found = -1;
    for (let k = stack.length - 1; k >= 0; k--) {
      if (tags[stack[k]].name === t.name) {
        found = k;
        break;
      }
    }
    if (found === -1) {
      t.bad = true;
      return;
    }
    for (let k = stack.length - 1; k > found; k--) tags[stack[k]].bad = true;
    stack.length = found;
  });
  for (const idx of stack) tags[idx].bad = true;

  let out = '';
  let last = 0;
  for (const t of tags) {
    if (!t.bad) continue;
    out += text.slice(last, t.start) + text.slice(t.start, t.end).replace(/</g, '&lt;').replace(/>/g, '&gt;');
    last = t.end;
  }
  return out + text.slice(last);
}

function cleanProseSegment(chunk: string): string {
  let out = escapeUnsafeHtmlTags(chunk);

  // 1. ChatGPT / OpenAI internal content-reference citations
  out = out.replace(/:chatgpt-content-reference\{index="[^"]*"\}/g, '');
  out = out.replace(/:contentReference\[[^\]]*\]\{[^}]*\}/g, '');

  // 2. Bracketed dagger citations e.g. 【4:0†source】
  out = out.replace(/【[^】]*†[^】]*】/g, '');

  // 3. Perplexity / ChatGPT internal cite tokens e.g. citeturn0search1
  out = out.replace(/[\uE200-\uE202]*\bciteturn\d+\w+\b[\uE200-\uE202]*/gi, '');

  // 4. Broken local/sandbox Markdown images (![alt](src) without http://, https://, or data:)
  // Must run BEFORE sandbox:/ link unwrapping so no stray leading "!" remains.
  out = out.replace(/!\[([^\]]*)\]\(([^)\n]+)\)/g, (full, _alt: string, rawTarget: string) => {
    let url = rawTarget.trim();
    if (url.startsWith('<') && url.endsWith('>')) {
      url = url.slice(1, -1).trim();
    } else {
      const spaceIdx = url.search(/\s/);
      if (spaceIdx !== -1) {
        url = url.slice(0, spaceIdx);
      }
    }
    if (/^(?:https?:\/\/|data:)/i.test(url)) {
      return full;
    }
    return '';
  });

  // 5. Broken sandbox:/ and file:// links -> preserve readable label text
  out = out.replace(
    /(?:\*{0,2}`?([^\s\[\]()`*]+)`?\*{0,2}\s*)?\[([^\]]+)\]\((?:sandbox:|attachment:)([^)\s]+)\)(\*{0,2})/gi,
    (_full, prefix: string | undefined, label: string, path: string, trailing: string) => {
      const formatted = formatSandboxAttachment(label, path);
      let name = path.split(/[?#]/)[0].split('/').filter(Boolean).pop() || '';
      try {
        name = decodeURIComponent(name);
      } catch {
        /* keep raw */
      }
      const cleanLabel = label.replace(/\*\*/g, '').replace(/`/g, '').trim();
      if (prefix && prefix.trim() !== name && prefix.trim() !== cleanLabel) {
        // Prefix is unrelated text: keep it, only the link is normalized.
        return `${_full.slice(0, _full.indexOf('['))}${formatted}${trailing}`;
      }
      // Wrapping ** around "name[Label](link)" is consumed together with the prefix.
      const wrapped = prefix !== undefined && /^\*\*/.test(_full);
      return wrapped ? formatted : `${formatted}${trailing}`;
    }
  );
  out = out.replace(/\[([^\]]+)\]\(sandbox:\/[^)]+\)/gi, '$1');
  out = out.replace(/\[([^\]]+)\]\(file:\/\/[^)]+\)/gi, '$1');
  out = out.replace(/sandbox:\/\S+/gi, '');

  // 6. Normalize circular bullet markers (•, ◦, ▪) into standard Markdown list items
  out = out.replace(/^([ \t]*)[•◦▪][ \t]+/gm, '$1- ');
  out = out.replace(/([^\n])[ \t]*[•◦▪][ \t]+/g, '$1\n- ');

  // 7. Split inline/concatenated numbered list items onto separate lines without breaking decimals (1.4, 12.7 mm)
  for (let i = 0; i < 50; i++) {
    const next = out
      .replace(
        /([^\n][.:;!?])[ \t]+([1-9]\d?\.[ \t]+(?=[A-Za-zА-Яа-яЁё`*_\[("'«]))/g,
        '$1\n$2'
      )
      .replace(
        /(^|\n)([ \t]*\d+\.[ \t]+[^\n]+?)[ \t]+([1-9]\d?\.[ \t]+(?=[A-Za-zА-Яа-яЁё`*_\[("'«]))/g,
        '$1$2\n$3'
      );
    if (next === out) {
      break;
    }
    out = next;
  }

  // 8. Collapse accidental multi-spaces left inside lines without changing indentation
  // Do not strip the space before Markdown image syntax `![alt](url)`.
  out = out.replace(/(\S)[ \t]{2,}/g, '$1 ');
  out = out.replace(/ +([,.;:?]|!(?!\[))/g, '$1');

  return out;
}

/**
 * Removes internal AI assistant citation tokens and broken sandbox:/ links
 * from prose while leaving fenced and inline code untouched.
 */
export function cleanAiArtifacts(input: string): string {
  const markdown = convertTsvTables(input);
  const segments: string[] = [];
  let lastIndex = 0;

  for (const match of markdown.matchAll(CODE_SEGMENT_REGEX)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      segments.push(cleanProseSegment(markdown.slice(lastIndex, idx)));
    }
    segments.push(match[0]);
    lastIndex = idx + match[0].length;
  }

  if (lastIndex < markdown.length) {
    segments.push(cleanProseSegment(markdown.slice(lastIndex)));
  }

  // Final dedupe pass: name`name` -> `name`
  return segments
    .join('')
    .replace(/(?<![A-Za-z0-9_.-])`?([A-Za-z0-9_.-]+)``?\1`/g, '`$1`');
}

export function hasAiArtifacts(markdown: string): boolean {
  return cleanAiArtifacts(markdown) !== markdown;
}
