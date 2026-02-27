import { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { FileCode, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import type { SearchResultItem } from '../api';

interface CodeResultCardProps {
  result: SearchResultItem;
  isSelected: boolean;
  index: number;
}

// Map our language names to syntax highlighter language keys
const LANG_MAP: Record<string, string> = {
  javascript: 'javascript',
  typescript: 'typescript',
  python: 'python',
};

export default function CodeResultCard({ result, isSelected, index }: CodeResultCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const displayCode = expanded ? result.code : result.code.split('\n').slice(0, 8).join('\n');
  const hasMoreLines = result.code.split('\n').length > 8;
  const lang = LANG_MAP[result.language] || 'text';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Badge colors based on type
  const typeColors: Record<string, string> = {
    function: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    class: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    method: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    module: 'text-gray-400 bg-gray-500/10 border-gray-500/20',
  };

  return (
    <div
      className={`code-result border-b border-white/5 transition-all animate-in ${
        isSelected ? 'bg-white/[0.03]' : 'hover:bg-white/[0.02]'
      }`}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-3">
        <FileCode className="w-4 h-4 text-green-400 shrink-0" />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white truncate">
              {result.name}
            </span>
            <span
              className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                typeColors[result.type] || typeColors.module
              }`}
            >
              {result.type}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-gray-500">
            <span className="truncate">{result.relativePath}</span>
            <span>·</span>
            <span>L{result.startLine}–{result.endLine}</span>
            <span>·</span>
            <span>{result.language}</span>
          </div>
        </div>

        {/* Score */}
        <div className="score-badge shrink-0">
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
      <div className="px-3 pb-3">
        <div className="rounded-lg overflow-hidden bg-[#0d1117] border border-white/5">
          <SyntaxHighlighter
            language={lang}
            style={oneDark}
            showLineNumbers
            startingLineNumber={result.startLine}
            customStyle={{
              background: 'transparent',
              fontSize: '12.5px',
              lineHeight: '1.6',
              margin: 0,
              padding: '12px 16px',
            }}
            lineNumberStyle={{
              color: '#3b4048',
              fontSize: '11px',
              paddingRight: '16px',
              minWidth: '2.5em',
            }}
          >
            {displayCode}
          </SyntaxHighlighter>

          {hasMoreLines && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="w-full flex items-center justify-center gap-1 py-2 text-[11px] text-gray-500
                       hover:text-green-400 transition border-t border-white/5 hover:bg-white/[0.02]"
            >
              {expanded ? (
                <>
                  <ChevronUp className="w-3 h-3" /> Show less
                </>
              ) : (
                <>
                  <ChevronDown className="w-3 h-3" /> Show {result.code.split('\n').length - 8} more lines
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
