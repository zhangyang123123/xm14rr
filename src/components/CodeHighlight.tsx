import { useEffect, useRef, useMemo } from 'react';
import hljs from 'highlight.js';
import 'highlight.js/styles/atom-one-dark.css';
import type { LanguageType } from '../types';

interface CodeHighlightProps {
  code: string;
  language: LanguageType;
  searchQuery?: string;
}

const LANG_MAP: Record<LanguageType, string> = {
  javascript: 'javascript',
  typescript: 'typescript',
  python: 'python',
  css: 'css',
  html: 'html',
  sql: 'sql',
  shell: 'bash',
  other: 'plaintext',
};

export default function CodeHighlight({ code, language, searchQuery = '' }: CodeHighlightProps) {
  const codeRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLPreElement>(null);

  const highlightRegex = useMemo(() => {
    if (!searchQuery.trim()) return null;
    try {
      const escaped = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(${escaped})`, 'gi');
    } catch {
      return null;
    }
  }, [searchQuery]);

  useEffect(() => {
    if (codeRef.current) {
      codeRef.current.removeAttribute('data-highlighted');
      hljs.highlightElement(codeRef.current);
    }
  }, [code, language]);

  useEffect(() => {
    if (!containerRef.current || !highlightRegex) return;

    const marks = containerRef.current.querySelectorAll('mark.search-hl');
    marks.forEach((m) => {
      const parent = m.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(m.textContent || ''), m);
        parent.normalize();
      }
    });

    if (!searchQuery.trim()) return;

    const walker = document.createTreeWalker(
      containerRef.current,
      NodeFilter.SHOW_TEXT,
      null
    );

    const textNodes: Text[] = [];
    let node: Text | null;
    while ((node = walker.nextNode() as Text | null)) {
      if (node.nodeValue && highlightRegex.test(node.nodeValue)) {
        highlightRegex.lastIndex = 0;
        textNodes.push(node);
      }
    }

    for (const textNode of textNodes) {
      highlightRegex.lastIndex = 0;
      const text = textNode.nodeValue || '';
      const frag = document.createDocumentFragment();
      let lastIndex = 0;
      let match: RegExpExecArray | null;

      while ((match = highlightRegex.exec(text)) !== null) {
        if (match.index > lastIndex) {
          frag.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
        }
        const mark = document.createElement('mark');
        mark.className = 'search-hl';
        mark.style.backgroundColor = '#fef08a';
        mark.style.color = '#1a1a2e';
        mark.style.padding = '1px 2px';
        mark.style.borderRadius = '2px';
        mark.textContent = match[1];
        frag.appendChild(mark);
        lastIndex = highlightRegex.lastIndex;
      }

      if (lastIndex < text.length) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex)));
      }

      textNode.parentNode?.replaceChild(frag, textNode);
    }
  }, [highlightRegex, searchQuery, code, language]);

  const hlLang = LANG_MAP[language] || 'plaintext';

  return (
    <pre
      ref={containerRef}
      style={{
        margin: 0,
        padding: '20px',
        borderRadius: '8px',
        overflow: 'auto',
        fontSize: '14px',
        lineHeight: '1.6',
        maxHeight: '100%',
        backgroundColor: '#282c34',
      }}
    >
      <code ref={codeRef} className={`language-${hlLang}`}>
        {code}
      </code>
    </pre>
  );
}
