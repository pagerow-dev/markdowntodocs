export interface MergeFileItem {
  id: string;
  name: string;
  content: string;
}

export interface MergeOptions {
  documentTitle?: string;
  headerText?: string;
  footerText?: string;
  includeFileHeadings?: boolean;
  insertDivider?: boolean;
  pageBreakBetweenFiles?: boolean;
}

export interface MergeResult {
  markdown: string;
  title: string;
  headerText: string;
  footerText: string;
  fileCount: number;
}

export const DEMO_MERGE_CHAPTERS: MergeFileItem[] = [
  {
    id: 'demo-chapter-1',
    name: '01-executive-summary.md',
    content: `# Executive Overview

> [!NOTE]
> This chapter was combined locally using **Merge .md Files** with zero external uploads.

- ==Zero cloud roundtrips== for sensitive technical reports
- Native Word OMML equations: $E = mc^2$ and $\\alpha + \\beta = \\gamma$`,
  },
  {
    id: 'demo-chapter-2',
    name: '02-architecture-specs.md',
    content: `# System Architecture & Throughput

| Layer | Technology | Latency |
|:---|:---:|---:|
| Parser | Marked + DOMPurify | < 4 ms |
| Equations | KaTeX + Native OMML | < 2 ms |

$$T = \\frac{N}{t_{\\text{parse}} + t_{\\text{sanitize}}} \\approx 1.4 \\times 10^5 \\text{ tokens/s}$$`,
  },
];

export function mergeMarkdownFiles(
  files: MergeFileItem[],
  options: MergeOptions = {}
): MergeResult {
  const title = (options.documentTitle || '').trim();
  const headerText = (options.headerText || '').trim();
  const footerText = (options.footerText || '').trim();
  const includeFileHeadings = options.includeFileHeadings ?? true;
  const insertDivider = options.insertDivider ?? true;
  const pageBreakBetweenFiles = options.pageBreakBetweenFiles ?? false;

  const sections: string[] = [];

  if (title) {
    sections.push(`# ${title}`);
  }

  const nonEmpty = files.filter((f) => f.content.trim().length > 0 || f.name.trim().length > 0);
  nonEmpty.forEach((file, idx) => {
    const cleanBody = file.content.replace(/\r\n?/g, '\n').trim();
    const parts: string[] = [];
    if (includeFileHeadings && file.name.trim()) {
      const displayName = file.name.replace(/\.(md|markdown|txt)$/i, '');
      parts.push(`## ${displayName}`);
    }
    if (cleanBody) {
      parts.push(cleanBody);
    }
    if (parts.length > 0) {
      sections.push(parts.join('\n\n'));
    }
    if (idx < nonEmpty.length - 1) {
      if (pageBreakBetweenFiles) {
        sections.push('<!-- pagebreak -->');
      } else if (insertDivider) {
        sections.push('---');
      }
    }
  });

  const markdown = sections.join('\n\n').trim() + (sections.length ? '\n' : '');

  return {
    markdown,
    title,
    headerText,
    footerText,
    fileCount: nonEmpty.length,
  };
}
