import { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { FileCode, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import type { SearchResultItem } from '../api';

interface CodeResultCardProps {
  result: SearchResultItem;
  isSelected: boolean;
  index: number;
  query: string;
}

// Map our language names to syntax highlighter language keys
const LANG_MAP: Record<string, string> = {
  javascript: 'javascript',
  typescript: 'typescript',
  python: 'python',
};

export default function CodeResultCard({ result, isSelected, index, query }: CodeResultCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const previewLines = 8;
  const codeLines = result.code.split('\n');
  const displayCode = expanded ? result.code : codeLines.slice(0, previewLines).join('\n');
  const hasMoreLines = codeLines.length > previewLines;
  const lang = LANG_MAP[result.language] || 'text';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Badge colors based on type
  const typeColors: Record<string, string> = {
    function: 'text-blue-300 bg-blue-500/10 border-blue-500/25',
    class: 'text-violet-300 bg-violet-500/10 border-violet-500/25',
    method: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
    module: 'text-slate-300 bg-slate-500/10 border-slate-500/25',
  };

  return (
    <div
      className={`code-result border-b border-white/5 transition-all animate-in ${
        isSelected ? 'bg-emerald-500/[0.04]' : 'hover:bg-white/[0.015]'
      }`}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Header */}
      <div className="flex items-start gap-3 px-4 py-3">
        <FileCode className="mt-0.5 h-4 w-4 text-emerald-300 shrink-0" />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="text-base font-semibold text-slate-100 truncate">
              {result.name}
            </span>
            <span
              className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border uppercase tracking-wide ${
                typeColors[result.type] || typeColors.module
              }`}
            >
              {result.type}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-[12px] text-slate-400">
            <span className="truncate">{result.relativePath}</span>
            <span>·</span>
            <span>L{result.startLine}–{result.endLine}</span>
            <span>·</span>
            <span>{result.language}</span>
          </div>
          <p className="mt-2 text-[13px] text-slate-300 line-clamp-1">
            {result.summary || `Code snippet from ${result.relativePath}`}
          </p>
        </div>

        {/* Score */}
        <div className="score-badge shrink-0 mt-0.5">
          {(result.score * 100).toFixed(0)}%
        </div>

        {/* Actions */}
        <button
          onClick={handleCopy}
          className="p-1.5 rounded-lg hover:bg-white/5 text-gray-500 hover:text-white transition shrink-0"
          title="Copy code"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-green-400" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Code */}
      <div className="px-4 pb-3">
        <div className="rounded-lg overflow-hidden bg-[#0b1119] border border-white/8">
          <SyntaxHighlighter
            language={lang}
            style={oneDark}
            showLineNumbers
            startingLineNumber={result.startLine}
            customStyle={{
              background: 'transparent',
              fontSize: '12px',
              lineHeight: '1.5',
              margin: 0,
              padding: '10px 14px',
            }}
            lineNumberStyle={{
              color: '#3b4048',
              fontSize: '10px',
              paddingRight: '14px',
              minWidth: '2.5em',
            }}
          >
            {displayCode}
          </SyntaxHighlighter>

          {hasMoreLines && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="w-full flex items-center justify-center gap-1 py-2 text-[11px] text-slate-400
                       hover:text-emerald-300 transition border-t border-white/5 hover:bg-white/[0.02]"
            >
              {expanded ? (
                <>
                  <ChevronUp className="w-3 h-3" /> Show less
                </>
              ) : (
                <>
                  <ChevronDown className="w-3 h-3" /> Show {codeLines.length - previewLines} more lines
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
