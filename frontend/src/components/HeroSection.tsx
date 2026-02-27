import { useState, useEffect, useRef } from 'react';
import { Search, FolderOpen, Shield, Zap, Leaf } from 'lucide-react';
import { api, type HealthResponse, type IndexResponse } from '../api';
import IndexModal from './IndexModal';

interface HeroSectionProps {
  onSearchClick: () => void;
  health: HealthResponse | null;
  onIndexComplete?: () => void;
}

export default function HeroSection({ onSearchClick, health, onIndexComplete }: HeroSectionProps) {
  const [indexDir, setIndexDir] = useState('');
  const [showIndex, setShowIndex] = useState(false);
  const [indexResult, setIndexResult] = useState<IndexResponse | null>(null);
  const [indexing, setIndexing] = useState(false);

  const handleIndex = async () => {
    if (!indexDir.trim()) return;
    setIndexing(true);
    try {
      const result = await api.index(indexDir.trim());
      setIndexResult(result);
      setShowIndex(true);
      // Trigger real-time health refresh so chunk count updates immediately
      onIndexComplete?.();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIndexing(false);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center px-6 py-12">
      <div className="max-w-7xl w-full grid lg:grid-cols-2 gap-12 items-center">
        {/* ── Left: Hero Text ── */}
        <div className="space-y-8 animate-in">
          <div className="inline-flex items-center gap-2 glass-subtle px-4 py-1.5 text-xs text-green-400 font-medium">
            <Shield className="w-3.5 h-3.5" />
            100% Offline · Your code never leaves your laptop
          </div>

          <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight">
            <span className="text-white">Build </span>
            <span className="bg-gradient-to-r from-green-400 to-emerald-300 bg-clip-text text-transparent">
              AI search
            </span>
            <span className="text-white"> that<br />runs while you </span>
            <span className="bg-gradient-to-r from-green-300 to-teal-400 bg-clip-text text-transparent">
              code
            </span>
          </h1>

          <p className="text-lg text-gray-400 max-w-lg leading-relaxed">
            AMD-accelerated semantic code search. No cloud costs, no privacy leaks,
            and <span className="text-green-400 font-semibold">80% less energy</span> than
            using a cloud LLM for search.
          </p>

          {/* Index a folder */}
          <div className="flex flex-col sm:flex-row gap-3 max-w-lg">
            <div className="relative flex-1">
              <FolderOpen className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="text"
                value={indexDir}
                onChange={(e) => setIndexDir(e.target.value)}
                placeholder="Enter folder path to index..."
                className="search-input w-full pl-10 pr-4 py-3 text-sm"
                onKeyDown={(e) => e.key === 'Enter' && handleIndex()}
              />
            </div>
            <button
              onClick={handleIndex}
              disabled={indexing || !indexDir.trim()}
              className="btn-primary whitespace-nowrap flex items-center gap-2 disabled:opacity-50"
            >
              {indexing ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Indexing...
                </>
              ) : (
                <>Index Repo</>
              )}
            </button>
          </div>

          {/* Quick action */}
          <button
            onClick={onSearchClick}
            className="btn-outline flex items-center gap-2 text-sm"
          >
            <Search className="w-4 h-4" />
            Search indexed code
            <kbd className="ml-2 px-1.5 py-0.5 rounded bg-white/5 text-[10px] font-mono text-gray-500">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* ── Right: Feature Cards (matching the image's stats + testimonial cards) ── */}
        <div className="space-y-4 animate-in" style={{ animationDelay: '200ms' }}>
          {/* Stats card */}
          <div className="glass p-6 space-y-3">
            <AnimatedCounter value={health?.indexed ?? 0} />
            <p className="text-sm text-gray-400">
              Code chunks indexed and searchable locally.
              {health?.indexed
                ? ' Your codebase is ready for semantic search.'
                : ' Index a repository to get started.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Testimonial-style card 1 */}
            <div className="glass p-5 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-green-400" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">AMD DirectML</div>
                  <div className="text-[10px] text-gray-500">Hardware Acceleration</div>
                </div>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                "Intelligence per Watt — local AMD inference at 15W TDP vs.
                cloud GPU clusters at 300W+."
              </p>
            </div>

            {/* Testimonial-style card 2 */}
            <div className="glass p-5 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <Leaf className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">Carbon Aware</div>
                  <div className="text-[10px] text-gray-500">Energy Efficient</div>
                </div>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                "No cloud costs, no privacy leaks. Your code stays on your device
                with 80% less energy."
              </p>
            </div>
          </div>

          {/* Privacy warning banner */}
          <div className="glass-subtle p-4 flex items-center gap-3">
            <Shield className="w-5 h-5 text-green-400 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-green-300">Zero Data Transmission</p>
              <p className="text-[11px] text-gray-500">
                All embeddings generated locally. No API keys needed. Works fully offline.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Index Result Modal */}
      {showIndex && indexResult && (
        <IndexModal result={indexResult} onClose={() => setShowIndex(false)} />
      )}
    </main>
  );
}

/* ── Animated Counter ── */
function AnimatedCounter({ value }: { value: number }) {
  const [displayed, setDisplayed] = useState(0);
  const prevValue = useRef(0);

  useEffect(() => {
    const start = prevValue.current;
    const end = value;
    if (start === end) return;

    const duration = 800;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        prevValue.current = end;
      }
    };

    requestAnimationFrame(animate);
  }, [value]);

  return (
    <div className="stat-number flex items-baseline gap-2">
      <span>{displayed.toLocaleString()}</span>
      {value > 0 && (
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-green-400 font-normal">live</span>
        </div>
      )}
    </div>
  );
}
