import { useEffect, useRef, useState } from 'react';
import { BarChart3, Zap, Leaf, TrendingUp } from 'lucide-react';
import type { SearchEnergyEntry } from '../App';

interface EnergyGraphProps {
  history: SearchEnergyEntry[];
}

export default function EnergyGraph({ history }: EnergyGraphProps) {
  const [animatedBars, setAnimatedBars] = useState<number[]>([]);
  const [cumulativeSaved, setCumulativeSaved] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Animate bars when new entries arrive
  useEffect(() => {
    if (history.length === 0) return;
    // Start new bar at 0 width, then animate to full
    setAnimatedBars((prev) => {
      const next = [...prev];
      while (next.length < history.length) {
        next.push(0);
      }
      return next;
    });

    // Trigger animation after a tick
    const timer = setTimeout(() => {
      setAnimatedBars(history.map(() => 1));
    }, 50);

    // Update cumulative
    const total = history.reduce((sum, e) => sum + e.savedCarbonG, 0);
    setCumulativeSaved(total);

    // Scroll to latest bar
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }

    return () => clearTimeout(timer);
  }, [history]);

  // Animate cumulative counter
  const [displayedTotal, setDisplayedTotal] = useState(0);
  useEffect(() => {
    if (cumulativeSaved === 0) return;
    const start = displayedTotal;
    const end = cumulativeSaved;
    const duration = 800;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayedTotal(start + (end - start) * eased);
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [cumulativeSaved]);

  const maxSaved = Math.max(...history.map((e) => e.savedCarbonG), 0.001);

  return (
    <section className="relative py-20 px-6">
      {/* Background subtle glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full bg-green-500/[0.02] blur-[120px]" />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 glass-subtle px-4 py-1.5 text-xs text-green-400 font-medium">
            <BarChart3 className="w-3.5 h-3.5" />
            Live Search Analytics
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-white">
            Energy saved{' '}
            <span className="bg-gradient-to-r from-green-400 to-emerald-300 bg-clip-text text-transparent">
              per search
            </span>
          </h2>
          <p className="text-gray-400 text-base">
            Every search you make locally saves energy compared to a cloud API call.
            Watch the savings grow in real time.
          </p>
        </div>

        {/* Main graph card */}
        <div className="glass p-8 space-y-6">
          {/* Top stats row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Search Energy Savings</h3>
                <p className="text-xs text-gray-500">Updated live as you search</p>
              </div>
            </div>

            <div className="flex items-center gap-6">
              {/* Total searches */}
              <div className="text-center">
                <div className="text-2xl font-bold text-white font-mono">
                  {history.length}
                </div>
                <div className="text-[10px] text-gray-500 uppercase tracking-wider">Searches</div>
              </div>
              {/* Total carbon saved */}
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400 font-mono">
                  {displayedTotal.toFixed(2)}g
                </div>
                <div className="text-[10px] text-gray-500 uppercase tracking-wider">CO₂ Saved</div>
              </div>
              {/* Live indicator */}
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-[11px] text-green-500 font-medium">Live</span>
              </div>
            </div>
          </div>

          {/* Graph area */}
          {history.length === 0 ? (
            /* Empty state */
            <div className="relative h-64 flex items-center justify-center border border-dashed border-white/10 rounded-2xl">
              {/* Grid lines (decorative) */}
              <div className="absolute inset-0 overflow-hidden rounded-2xl">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="absolute left-0 right-0 border-t border-white/[0.03]"
                    style={{ top: `${(i + 1) * 20}%` }}
                  />
                ))}
              </div>
              <div className="text-center space-y-3 z-10">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-green-500/10 flex items-center justify-center">
                  <Zap className="w-7 h-7 text-green-400/40" />
                </div>
                <p className="text-gray-500 text-sm font-medium">No searches yet</p>
                <p className="text-gray-600 text-xs max-w-xs">
                  Press <kbd className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] font-mono text-gray-400">Ctrl+K</kbd> to
                  search and watch the energy savings graph grow!
                </p>
              </div>
            </div>
          ) : (
            /* Animated bar chart */
            <div className="space-y-3">
              {/* Y-axis label */}
              <div className="flex items-center justify-between text-[10px] text-gray-600 uppercase tracking-wider px-1">
                <span>Query</span>
                <span>CO₂ Saved (g)</span>
              </div>

              {/* Scrollable bars container */}
              <div
                ref={scrollRef}
                className="space-y-2 max-h-80 overflow-y-auto pr-2 custom-scrollbar"
              >
                {history.map((entry, idx) => {
                  const barWidth = (entry.savedCarbonG / maxSaved) * 100;
                  const isAnimated = animatedBars[idx] === 1;
                  const isHovered = hoveredIdx === idx;

                  return (
                    <div
                      key={idx}
                      className={`group relative flex items-center gap-3 p-3 rounded-xl transition-all duration-300 cursor-pointer ${
                        isHovered
                          ? 'bg-green-500/10 border border-green-500/20'
                          : 'bg-white/[0.02] border border-transparent hover:bg-white/[0.04]'
                      }`}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    >
                      {/* Search number */}
                      <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0">
                        <span className="text-xs font-bold text-green-400 font-mono">
                          {idx + 1}
                        </span>
                      </div>

                      {/* Bar + info */}
                      <div className="flex-1 min-w-0 space-y-1.5">
                        {/* Query text */}
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-gray-300 truncate font-medium">
                            {entry.query}
                          </span>
                          <span className="text-xs text-green-400 font-mono font-bold shrink-0">
                            {entry.savedCarbonG.toFixed(4)}g
                          </span>
                        </div>

                        {/* Animated bar */}
                        <div className="h-6 w-full bg-white/[0.03] rounded-lg overflow-hidden relative">
                          {/* Grid lines */}
                          {[25, 50, 75].map((p) => (
                            <div
                              key={p}
                              className="absolute top-0 bottom-0 w-px bg-white/[0.03]"
                              style={{ left: `${p}%` }}
                            />
                          ))}

                          {/* Animated green bar */}
                          <div
                            className="h-full rounded-lg relative overflow-hidden"
                            style={{
                              width: isAnimated ? `${Math.max(barWidth, 3)}%` : '0%',
                              transition: 'width 1s cubic-bezier(0.16, 1, 0.3, 1)',
                            }}
                          >
                            {/* Gradient fill */}
                            <div className="absolute inset-0 bg-gradient-to-r from-green-500/80 via-emerald-400/70 to-green-400/60" />

                            {/* Shimmer animation */}
                            <div
                              className="absolute inset-0 opacity-30"
                              style={{
                                background:
                                  'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.3) 50%, transparent 100%)',
                                animation: isAnimated ? 'shimmer 2s ease-in-out infinite' : 'none',
                              }}
                            />

                            {/* Glow at end */}
                            <div className="absolute right-0 top-0 bottom-0 w-4 bg-gradient-to-l from-green-300/40 to-transparent" />
                          </div>

                          {/* Percentage label inside bar */}
                          {isAnimated && barWidth > 15 && (
                            <div
                              className="absolute top-1/2 -translate-y-1/2 text-[9px] font-mono text-white/80 font-bold"
                              style={{ left: `${Math.min(barWidth - 8, 90)}%` }}
                            >
                              {entry.savedPercent}%
                            </div>
                          )}
                        </div>

                        {/* Details row */}
                        <div className={`flex items-center gap-3 text-[10px] text-gray-600 transition-all duration-300 ${
                          isHovered ? 'opacity-100 max-h-10' : 'opacity-0 max-h-0 overflow-hidden'
                        }`}>
                          <span className="flex items-center gap-1">
                            <Zap className="w-2.5 h-2.5 text-green-400" />
                            Local: {entry.localLatencyMs.toFixed(1)}ms
                          </span>
                          <span className="flex items-center gap-1">
                            <Zap className="w-2.5 h-2.5 text-red-400" />
                            Cloud: ~{entry.cloudLatencyMs}ms
                          </span>
                          <span className="flex items-center gap-1">
                            <Leaf className="w-2.5 h-2.5 text-green-400" />
                            {entry.savedPercent}% energy saved
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Cumulative timeline bar at bottom */}
              <div className="pt-4 border-t border-white/5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400 font-medium flex items-center gap-1.5">
                    <Leaf className="w-3.5 h-3.5 text-green-400" />
                    Cumulative Carbon Savings
                  </span>
                  <span className="text-green-400 font-mono font-bold">
                    {displayedTotal.toFixed(4)}g CO₂
                  </span>
                </div>
                <div className="h-3 w-full bg-white/[0.03] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full relative overflow-hidden"
                    style={{
                      width: `${Math.min((cumulativeSaved / (maxSaved * 20)) * 100, 100)}%`,
                      transition: 'width 1s cubic-bezier(0.16, 1, 0.3, 1)',
                      minWidth: history.length > 0 ? '2%' : '0%',
                    }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-green-600 via-green-500 to-emerald-400" />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.2) 50%, transparent 100%)',
                        animation: 'shimmer 3s ease-in-out infinite',
                      }}
                    />
                  </div>
                </div>
                <p className="text-[10px] text-gray-600 text-center">
                  Each search saves ~{maxSaved.toFixed(4)}g CO₂ vs a cloud GPU API call
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
