import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Search, X, Clock, Cpu, Leaf, FileCode, Loader2, Sparkles, BarChart3, Zap, TrendingUp, Activity, Gauge } from 'lucide-react';
import { api, type SearchResultItem, type SearchResponse } from '../api';
import CodeResultCard from './CodeResultCard';
import type { SearchEnergyEntry } from '../App';

interface SearchModalProps {
  onClose: () => void;
  onSearchComplete?: (entry: SearchEnergyEntry) => void;
  energyHistory?: SearchEnergyEntry[];
}

function formatProviderLabel(provider: string) {
  if (provider === 'dml') return 'DirectML GPU';
  if (provider === 'cpu') return 'CPU Fallback';
  if (provider === 'mock') return 'Mock Fallback';
  return provider.toUpperCase();
}

export default function SearchModal({ onClose, onSearchComplete, energyHistory = [] }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [meta, setMeta] = useState<SearchResponse['meta'] | null>(null);
  const [showEnergyPanel, setShowEnergyPanel] = useState(false);
  const [carbon, setCarbon] = useState<SearchResponse['carbon'] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const analysis = useMemo(() => {
    if (!results.length) {
      return {
        avgScore: 0,
        topLanguage: '-',
        topType: '-',
      };
    }

    const avgScore =
      results.reduce((sum, item) => sum + item.score, 0) / Math.max(results.length, 1);

    const langCount: Record<string, number> = {};
    const typeCount: Record<string, number> = {};
    results.forEach((item) => {
      langCount[item.language] = (langCount[item.language] || 0) + 1;
      typeCount[item.type] = (typeCount[item.type] || 0) + 1;
    });

    const topLanguage = Object.entries(langCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '-';
    const topType = Object.entries(typeCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '-';

    return {
      avgScore,
      topLanguage,
      topType,
    };
  }, [results]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Debounced search
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>();

  const performSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setMeta(null);
      setCarbon(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await api.search(q, { topK: 10 });
      setResults(data.results);
      setMeta(data.meta);
      setCarbon(data.carbon);
      setSelectedIdx(0);
      // Track energy savings for the graph
      if (data.carbon && onSearchComplete) {
        onSearchComplete({
          query: q,
          savedCarbonG: data.carbon.savedCarbonG,
          savedPercent: data.carbon.savedPercent,
          localLatencyMs: data.carbon.localLatencyMs,
          cloudLatencyMs: data.carbon.cloudLatencyMs,
          timestamp: Date.now(),
        });
      }
    } catch (err: any) {
      setError(err.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [onSearchComplete]);

  const handleInput = (value: string) => {
    setQuery(value);
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => performSearch(value), 300);
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(searchTimeout.current);
      performSearch(query);
    }
  };

  // Scroll selected into view
  useEffect(() => {
    const el = resultsRef.current?.children[selectedIdx] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedIdx]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[5vh] bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl mx-4 glass overflow-hidden animate-in flex flex-col"
        style={{ maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Search Input ── */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/5">
          {loading ? (
            <Loader2 className="w-5 h-5 text-green-400 animate-spin shrink-0" />
          ) : (
            <Search className="w-5 h-5 text-green-400 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search your codebase semantically..."
            className="flex-1 bg-transparent text-white text-lg placeholder:text-gray-600 outline-none"
          />
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/5 text-gray-500 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Meta bar ── */}
        {meta && (
          <div className="flex items-center gap-4 px-5 py-2 bg-white/[0.02] border-b border-white/5 text-[11px] text-gray-500">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-green-400" />
              {meta.totalResults} results
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {meta.searchTimeMs}ms
            </span>
            <span className="flex items-center gap-1">
              <Cpu className="w-3 h-3" />
              {formatProviderLabel(meta.provider)}
            </span>
            {carbon && (
              <span className="flex items-center gap-1 ml-auto text-green-500">
                <Leaf className="w-3 h-3" />
                {carbon.savedPercent}% energy saved vs cloud
              </span>
            )}
          </div>
        )}

        {/* ── Analysis strip ── */}
        {results.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 px-4 py-3 border-b border-white/5 bg-gradient-to-r from-emerald-950/30 via-transparent to-transparent">
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2">
              <div className="text-[10px] uppercase tracking-wide text-emerald-300">Average Relevance</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm text-white">
                <Gauge className="w-3.5 h-3.5 text-emerald-300" />
                {(analysis.avgScore * 100).toFixed(0)}%
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
              <div className="text-[10px] uppercase tracking-wide text-slate-400">Dominant Language</div>
              <div className="mt-1 text-sm text-slate-100">{analysis.topLanguage}</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
              <div className="text-[10px] uppercase tracking-wide text-slate-400">Most Common Type</div>
              <div className="mt-1 text-sm text-slate-100">{analysis.topType}</div>
            </div>
          </div>
        )}

        {/* ── Results ── */}
        <div
          ref={resultsRef}
          className="overflow-y-auto stagger-children flex-1 min-h-0"
        >
          {/* Empty state */}
          {!loading && !error && results.length === 0 && query.length === 0 && (
            <div className="p-12 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-green-500/10 flex items-center justify-center">
                <Search className="w-8 h-8 text-green-400/50" />
              </div>
              <div>
                <p className="text-gray-400 font-medium">Semantic Code Search</p>
                <p className="text-sm text-gray-600 mt-1">
                  Type a natural language query to find relevant code in your indexed repositories.
                </p>
              </div>
              <div className="flex items-center justify-center gap-4 text-[11px] text-gray-600">
                <span className="flex items-center gap-1">
                  <Cpu className="w-3 h-3" /> GPU accelerated when available
                </span>
                <span className="flex items-center gap-1">
                  <Leaf className="w-3 h-3" /> Carbon aware
                </span>
                <span className="flex items-center gap-1">
                  <FileCode className="w-3 h-3" /> Function-level
                </span>
              </div>
            </div>
          )}

          {/* No results */}
          {!loading && !error && results.length === 0 && query.length > 0 && (
            <div className="p-12 text-center space-y-2">
              <p className="text-gray-400">No results found</p>
              <p className="text-sm text-gray-600">
                Make sure you've indexed a repository first.
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="p-6 text-center">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Results list */}
          {results.map((result, idx) => (
            <CodeResultCard
              key={result.id}
              result={result}
              isSelected={idx === selectedIdx}
              index={idx}
              query={query}
            />
          ))}
        </div>

        {/* ── Energy Impact Panel ── */}
        {showEnergyPanel && (
          <InlineEnergyPanel history={energyHistory} />
        )}

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-5 py-2.5 border-t border-white/5 bg-white/[0.02] text-[11px] text-gray-600">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-white/5 text-[9px] font-mono">↑↓</kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-white/5 text-[9px] font-mono">esc</kbd>
              close
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowEnergyPanel(!showEnergyPanel)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all duration-300 ${
                showEnergyPanel
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30 shadow-[0_0_12px_rgba(34,197,94,0.15)]'
                  : 'hover:bg-white/5 text-gray-500 hover:text-green-400 border border-transparent'
              }`}
            >
              <Activity className="w-3 h-3" />
              <span className="font-medium">{showEnergyPanel ? 'Hide' : 'Show'} Energy Graph</span>
              {energyHistory.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-green-500/20 text-green-400 text-[9px] font-bold font-mono">
                  {energyHistory.length}
                </span>
              )}
            </button>
            <div className="flex items-center gap-1.5 text-green-600">
              <Leaf className="w-3 h-3" />
              <span>100% Offline</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Inline Energy Panel (compact graph for the search modal) ─── */

function InlineEnergyPanel({ history }: { history: SearchEnergyEntry[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [animatedBars, setAnimatedBars] = useState<number[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const totalSaved = history.reduce((sum, e) => sum + e.savedCarbonG, 0);
  const avgLatencySaved = history.length
    ? history.reduce((sum, e) => sum + (e.cloudLatencyMs - e.localLatencyMs), 0) / history.length
    : 0;
  const maxSaved = Math.max(...history.map((e) => e.savedCarbonG), 0.001);

  // Animate bars
  useEffect(() => {
    setAnimatedBars(new Array(history.length).fill(0));
    const timer = setTimeout(() => {
      setAnimatedBars(new Array(history.length).fill(1));
    }, 60);
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
    return () => clearTimeout(timer);
  }, [history.length]);

  return (
    <div className="border-t border-white/5 animate-in" style={{ animationDuration: '300ms' }}>
      {/* Glowing top border */}
      <div className="h-px bg-gradient-to-r from-transparent via-green-500/50 to-transparent" />

      <div className="p-5 space-y-4 bg-gradient-to-b from-green-500/[0.03] to-transparent">
        {/* Header row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-green-500/15 border border-green-500/20 flex items-center justify-center shadow-[0_0_15px_rgba(34,197,94,0.1)]">
              <BarChart3 className="w-4 h-4 text-green-400" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">Energy Impact</h4>
              <p className="text-[10px] text-gray-500">Live per-search carbon savings</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-[10px] text-green-500 font-medium">Live</span>
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white/[0.03] border border-white/5 rounded-xl p-3 text-center relative overflow-hidden group hover:border-green-500/20 transition-colors">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative">
              <div className="text-lg font-bold text-green-400 font-mono">{totalSaved.toFixed(3)}g</div>
              <div className="text-[9px] text-gray-500 uppercase tracking-wider mt-0.5">CO₂ Saved</div>
            </div>
          </div>
          <div className="bg-white/[0.03] border border-white/5 rounded-xl p-3 text-center relative overflow-hidden group hover:border-blue-500/20 transition-colors">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative">
              <div className="text-lg font-bold text-blue-400 font-mono">{history.length}</div>
              <div className="text-[9px] text-gray-500 uppercase tracking-wider mt-0.5">Searches</div>
            </div>
          </div>
          <div className="bg-white/[0.03] border border-white/5 rounded-xl p-3 text-center relative overflow-hidden group hover:border-amber-500/20 transition-colors">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative">
              <div className="text-lg font-bold text-amber-400 font-mono">{avgLatencySaved.toFixed(0)}ms</div>
              <div className="text-[9px] text-gray-500 uppercase tracking-wider mt-0.5">Faster</div>
            </div>
          </div>
        </div>

        {history.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-6 space-y-2">
            <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center">
              <Zap className="w-5 h-5 text-green-400/40" />
            </div>
            <p className="text-gray-500 text-xs font-medium">No searches yet</p>
            <p className="text-gray-600 text-[10px]">
              Start searching to see real-time energy savings!
            </p>
          </div>
        ) : (
          /* Bar chart */
          <div className="space-y-2">
            <div
              ref={scrollRef}
              className="space-y-1.5 max-h-48 overflow-y-auto pr-1 custom-scrollbar"
            >
              {history.map((entry, idx) => {
                const barWidth = (entry.savedCarbonG / maxSaved) * 100;
                const isAnimated = animatedBars[idx] === 1;
                const isHovered = hoveredIdx === idx;

                return (
                  <div
                    key={idx}
                    className={`group relative flex items-center gap-2.5 p-2 rounded-lg transition-all duration-300 cursor-pointer ${
                      isHovered
                        ? 'bg-green-500/10 border border-green-500/20 shadow-[0_0_10px_rgba(34,197,94,0.08)]'
                        : 'bg-white/[0.02] border border-transparent hover:bg-white/[0.04]'
                    }`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    {/* Index badge */}
                    <div className="w-6 h-6 rounded-md bg-green-500/10 flex items-center justify-center shrink-0">
                      <span className="text-[10px] font-bold text-green-400 font-mono">{idx + 1}</span>
                    </div>

                    {/* Bar + info */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-gray-300 truncate font-medium max-w-[200px]">
                          {entry.query}
                        </span>
                        <span className="text-[10px] text-green-400 font-mono font-bold shrink-0">
                          -{entry.savedCarbonG.toFixed(4)}g
                        </span>
                      </div>

                      {/* Animated bar */}
                      <div className="h-4 w-full bg-white/[0.03] rounded-md overflow-hidden relative">
                        {[25, 50, 75].map((p) => (
                          <div
                            key={p}
                            className="absolute top-0 bottom-0 w-px bg-white/[0.03]"
                            style={{ left: `${p}%` }}
                          />
                        ))}
                        <div
                          className="h-full rounded-md relative overflow-hidden"
                          style={{
                            width: isAnimated ? `${Math.max(barWidth, 4)}%` : '0%',
                            transition: 'width 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
                          }}
                        >
                          <div className="absolute inset-0 bg-gradient-to-r from-green-500/80 via-emerald-400/70 to-green-400/60" />
                          <div
                            className="absolute inset-0 opacity-30"
                            style={{
                              background:
                                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.3) 50%, transparent 100%)',
                              animation: isAnimated ? 'shimmer 2s ease-in-out infinite' : 'none',
                            }}
                          />
                          <div className="absolute right-0 top-0 bottom-0 w-3 bg-gradient-to-l from-green-300/40 to-transparent" />
                        </div>
                        {isAnimated && barWidth > 20 && (
                          <div
                            className="absolute top-1/2 -translate-y-1/2 text-[8px] font-mono text-white/80 font-bold"
                            style={{ left: `${Math.min(barWidth - 10, 88)}%` }}
                          >
                            {entry.savedPercent}%
                          </div>
                        )}
                      </div>

                      {/* Hover details */}
                      <div
                        className={`flex items-center gap-2 text-[9px] text-gray-600 transition-all duration-300 ${
                          isHovered ? 'opacity-100 max-h-8' : 'opacity-0 max-h-0 overflow-hidden'
                        }`}
                      >
                        <span className="flex items-center gap-0.5">
                          <Zap className="w-2 h-2 text-green-400" />
                          Local: {entry.localLatencyMs.toFixed(0)}ms
                        </span>
                        <span className="flex items-center gap-0.5">
                          <Zap className="w-2 h-2 text-red-400" />
                          Cloud: ~{entry.cloudLatencyMs}ms
                        </span>
                        <span className="flex items-center gap-0.5">
                          <Leaf className="w-2 h-2 text-green-400" />
                          {entry.savedPercent}% saved
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Cumulative bar */}
            <div className="pt-2 border-t border-white/5 space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-gray-400 font-medium flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-green-400" />
                  Cumulative Savings
                </span>
                <span className="text-green-400 font-mono font-bold">
                  {totalSaved.toFixed(4)}g CO₂
                </span>
              </div>
              <div className="h-2 w-full bg-white/[0.03] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full relative overflow-hidden"
                  style={{
                    width: `${Math.min((totalSaved / (maxSaved * 15)) * 100, 100)}%`,
                    transition: 'width 1s cubic-bezier(0.16, 1, 0.3, 1)',
                    minWidth: history.length > 0 ? '3%' : '0%',
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-green-600 via-green-500 to-emerald-400" />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.25) 50%, transparent 100%)',
                      animation: 'shimmer 3s ease-in-out infinite',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
