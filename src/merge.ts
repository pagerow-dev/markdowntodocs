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
    content: `# Executive Summary

> [!NOTE]
> Combined locally in your browser using **Merge .md Files** — your documents are never uploaded.

- Clear quarterly revenue highlights ready for Google Docs, Word, or PDF
- Editable Word equations when exported: $E = mc^2$ and $\\alpha + \\beta = \\gamma$`,
  },
  {
    id: 'demo-chapter-2',
    name: '02-budget-overview.md',
    content: `# Budget & Margin Overview

| Department | Q3 Spend | Q4 Budget | Status |
|:---|---:|---:|:---:|
| Marketing | €42,000 | €48,000 | On Track |
| Operations | €68,500 | €65,000 | Saved |

$$\\text{Margin} = \\frac{\\text{Revenue} - \\text{Costs}}{\\text{Revenue}} \\times 100\\% = 24.5\\%$$`,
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
