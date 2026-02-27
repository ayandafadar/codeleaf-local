import { useState, useEffect, useRef } from 'react';

export default function FeaturesSection() {
  return (
    <section id="features" className="relative py-28 px-6 overflow-hidden">
      {/* Ambient light */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] rounded-full bg-green-500/[0.04] blur-[150px]" />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Section header — left-aligned, editorial */}
        <div className="mb-20 max-w-xl">
          <p className="text-green-400 text-sm font-medium tracking-widest uppercase mb-4">
            Capabilities
          </p>
          <h2 className="font-display text-4xl md:text-[3.5rem] font-bold text-white leading-[1.1] mb-5">
            The complete local
            <br />
            <span className="bg-gradient-to-r from-green-400 via-emerald-300 to-teal-400 bg-clip-text text-transparent">
              AI search stack
            </span>
          </h2>
          <p className="text-gray-500 text-base leading-relaxed">
            Every layer of the pipeline runs on your machine. No API keys,
            no cloud, no compromises.
          </p>
        </div>

        {/* ── Bento Grid ── */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 auto-rows-[minmax(180px,auto)]">

          {/* ━━━ Card 1: Tree-Sitter (wide, with code visual) ━━━ */}
          <div className="md:col-span-4 bento-card group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0a0f0c]/80 p-7 flex flex-col justify-between hover:border-green-500/20 transition-all duration-500">
            <div className="absolute top-0 right-0 w-64 h-64 bg-green-500/[0.04] rounded-full blur-[80px] group-hover:bg-green-500/[0.07] transition-all duration-700" />
            <div>
              <p className="text-[11px] font-semibold text-green-500/80 uppercase tracking-[0.2em] mb-3">
                Code Intelligence
              </p>
              <h3 className="text-xl font-semibold text-white mb-2">
                AST-level code understanding
              </h3>
              <p className="text-sm text-gray-500 max-w-sm leading-relaxed">
                Tree-sitter parses your codebase into meaningful semantic units —
                functions, classes, methods — not naive line splits.
              </p>
            </div>
            {/* Inline code visual */}
            <div className="mt-5 rounded-xl bg-black/40 border border-white/[0.04] p-4 font-mono text-[12px] leading-[1.7] overflow-hidden">
              <div className="text-gray-600">
                <span className="text-gray-500">{'// '}</span>
                <span className="text-green-600">tree-sitter extracts each function →</span>
              </div>
              <div>
                <span className="text-purple-400">export</span>
                <span className="text-gray-400">{' '}</span>
                <span className="text-blue-400">function</span>
                <span className="text-gray-400">{' '}</span>
                <span className="text-emerald-300">authenticate</span>
                <span className="text-gray-500">(</span>
                <span className="text-orange-300">req</span>
                <span className="text-gray-500">,</span>
                <span className="text-gray-400">{' '}</span>
                <span className="text-orange-300">res</span>
                <span className="text-gray-500">,</span>
                <span className="text-gray-400">{' '}</span>
                <span className="text-orange-300">next</span>
                <span className="text-gray-500">{') {'}</span>
              </div>
              <div className="pl-4">
                <span className="text-purple-400">const</span>
                <span className="text-gray-400">{' '}</span>
                <span className="text-cyan-300">token</span>
                <span className="text-gray-400">{' = '}</span>
                <span className="text-orange-300">req</span>
                <span className="text-gray-500">.</span>
                <span className="text-cyan-300">headers</span>
                <span className="text-gray-500">[</span>
                <span className="text-amber-200">'authorization'</span>
                <span className="text-gray-500">];</span>
              </div>
              <div className="pl-4 text-gray-600">...</div>
              <div className="text-gray-500">{'}'}</div>
              <div className="mt-2 flex items-center gap-2 text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-green-500/10 text-green-400 border border-green-500/20">
                  function
                </span>
                <span className="px-1.5 py-0.5 rounded bg-white/5 text-gray-500 border border-white/5">
                  auth.ts:L14–L28
                </span>
                <span className="text-gray-600 ml-auto">chunk 1 of 47</span>
              </div>
            </div>
          </div>

          {/* ━━━ Card 2: AMD DirectML (tall, with power gauge) ━━━ */}
          <div className="md:col-span-2 md:row-span-2 bento-card group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0a0f0c]/80 p-7 flex flex-col justify-between hover:border-red-500/15 transition-all duration-500">
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-red-500/[0.05] rounded-full blur-[80px] group-hover:bg-red-500/[0.08] transition-all duration-700" />
            <div>
              <p className="text-[11px] font-semibold text-red-400/80 uppercase tracking-[0.2em] mb-3">
                Hardware
              </p>
              <h3 className="text-xl font-semibold text-white mb-2">
                AMD DirectML
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                GPU-accelerated inference through onnxruntime's DirectML provider.
                Your AMD silicon does the heavy lifting.
              </p>
            </div>
            {/* Power gauge visual */}
            <div className="mt-6 space-y-5">
              <PowerGauge label="AMD Local" watts={15} max={300} color="green" active />
              <PowerGauge label="Cloud GPU" watts={300} max={300} color="red" active={false} />
              <div className="pt-3 border-t border-white/[0.04] flex items-baseline gap-2">
                <span className="text-3xl font-bold font-mono text-white">20×</span>
                <span className="text-xs text-gray-500">less power per query</span>
              </div>
            </div>
            {/* Execution providers */}
            <div className="mt-5 flex flex-wrap gap-1.5">
              {['dml', 'cpu', 'cuda'].map((p, i) => (
                <span
                  key={p}
                  className={`text-[10px] font-mono px-2 py-1 rounded-md border ${
                    i === 0
                      ? 'bg-green-500/10 border-green-500/20 text-green-400'
                      : 'bg-white/[0.02] border-white/[0.05] text-gray-600'
                  }`}
                >
                  {p}
                </span>
              ))}
            </div>
          </div>

          {/* ━━━ Card 3: LanceDB (medium) ━━━ */}
          <div className="md:col-span-2 bento-card group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0a0f0c]/80 p-7 flex flex-col justify-between hover:border-blue-500/15 transition-all duration-500">
            <div className="absolute top-0 left-0 w-40 h-40 bg-blue-500/[0.04] rounded-full blur-[60px] group-hover:bg-blue-500/[0.07] transition-all duration-700" />
            <div>
              <p className="text-[11px] font-semibold text-blue-400/80 uppercase tracking-[0.2em] mb-3">
                Storage
              </p>
              <h3 className="text-lg font-semibold text-white mb-2">
                LanceDB Vectors
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                Local columnar vector database.
                No credentials, no cloud — just your SSD.
              </p>
            </div>
            {/* Mini table visual */}
            <div className="mt-4 rounded-lg bg-black/30 border border-white/[0.04] overflow-hidden text-[10px] font-mono">
              <div className="grid grid-cols-3 gap-px bg-white/[0.03] text-gray-500 px-3 py-1.5 font-semibold">
                <span>id</span>
                <span>vector[384]</span>
                <span>file</span>
              </div>
              {[
                { id: 'c_001', vec: '[0.23, -0.11, ...]', file: 'auth.ts' },
                { id: 'c_002', vec: '[0.08, 0.42, ...]', file: 'db.ts' },
                { id: 'c_003', vec: '[-0.15, 0.33, ...]', file: 'api.ts' },
              ].map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-3 gap-px px-3 py-1.5 border-t border-white/[0.03] text-gray-600 hover:bg-white/[0.02] transition"
                >
                  <span className="text-green-500/60">{row.id}</span>
                  <span className="text-blue-400/50">{row.vec}</span>
                  <span className="text-gray-500">{row.file}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ━━━ Card 4: Semantic Search (medium) ━━━ */}
          <div className="md:col-span-2 bento-card group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0a0f0c]/80 p-7 flex flex-col justify-between hover:border-purple-500/15 transition-all duration-500">
            <div className="absolute bottom-0 right-0 w-40 h-40 bg-purple-500/[0.04] rounded-full blur-[60px] group-hover:bg-purple-500/[0.07] transition-all duration-700" />
            <div>
              <p className="text-[11px] font-semibold text-purple-400/80 uppercase tracking-[0.2em] mb-3">
                Search
              </p>
              <h3 className="text-lg font-semibold text-white mb-2">
                Natural language queries
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                Ask in plain English. Cosine similarity finds the most
                relevant code in your index.
              </p>
            </div>
            {/* Query → Results mini visual */}
            <div className="mt-4 space-y-2">
              <div className="rounded-lg bg-black/30 border border-white/[0.04] px-3 py-2 text-xs flex items-center gap-2">
                <span className="text-purple-400/60">→</span>
                <span className="text-gray-400 italic">"find the rate limiter"</span>
              </div>
              {[
                { name: 'rateLimit()', file: 'middleware.ts', score: 94 },
                { name: 'throttle()', file: 'utils.ts', score: 78 },
              ].map((r) => (
                <div
                  key={r.name}
                  className="rounded-lg bg-black/20 border border-white/[0.03] px-3 py-2 text-[11px] flex items-center justify-between"
                >
                  <span className="text-gray-400">
                    <span className="text-emerald-400">{r.name}</span>
                    <span className="text-gray-600 ml-2">{r.file}</span>
                  </span>
                  <span className="font-mono text-green-400/70">{r.score}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* ━━━ Card 5: Privacy (accent banner) ━━━ */}
          <div className="md:col-span-3 bento-card group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0a0f0c]/80 p-7 hover:border-amber-500/15 transition-all duration-500">
            <div className="absolute top-0 right-0 w-56 h-56 bg-amber-500/[0.04] rounded-full blur-[90px] group-hover:bg-amber-500/[0.06] transition-all duration-700" />
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <div className="flex-1">
                <p className="text-[11px] font-semibold text-amber-400/80 uppercase tracking-[0.2em] mb-3">
                  Privacy
                </p>
                <h3 className="text-xl font-semibold text-white mb-2">
                  Your code stays yours
                </h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  No telemetry. No cloud endpoints. No API keys.
                  Complete air-gapped privacy for proprietary codebases.
                  Every byte of inference happens on-device.
                </p>
              </div>
              {/* Visual: blocked connection */}
              <div className="shrink-0 w-44 space-y-2">
                {[
                  { label: 'api.openai.com', blocked: true },
                  { label: 'cloud.google.com', blocked: true },
                  { label: 'localhost:3001', blocked: false },
                ].map((c) => (
                  <div
                    key={c.label}
                    className={`text-[10px] font-mono px-3 py-1.5 rounded-md border flex items-center gap-2 ${
                      c.blocked
                        ? 'bg-red-500/5 border-red-500/10 text-red-400/50 line-through'
                        : 'bg-green-500/5 border-green-500/15 text-green-400'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        c.blocked ? 'bg-red-400/50' : 'bg-green-400'
                      }`}
                    />
                    {c.label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ━━━ Card 6: Carbon (accent banner) ━━━ */}
          <div className="md:col-span-3 bento-card group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0a0f0c]/80 p-7 hover:border-emerald-500/15 transition-all duration-500">
            <div className="absolute bottom-0 left-0 w-56 h-56 bg-emerald-500/[0.04] rounded-full blur-[90px] group-hover:bg-emerald-500/[0.06] transition-all duration-700" />
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <div className="flex-1">
                <p className="text-[11px] font-semibold text-emerald-400/80 uppercase tracking-[0.2em] mb-3">
                  Sustainability
                </p>
                <h3 className="text-xl font-semibold text-white mb-2">
                  Intelligence per Watt
                </h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Real-time carbon tracking. Every query shows grams of CO₂ saved
                  compared to cloud GPU inference — the metric AMD built Slingshot around.
                </p>
              </div>
              {/* Mini live counter */}
              <div className="shrink-0 space-y-1 text-right">
                <CarbonCounter />
                <p className="text-[10px] text-gray-600">grams CO₂ saved this session</p>
                <div className="flex items-center justify-end gap-1.5 mt-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] text-emerald-500 font-medium">Tracking live</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Language pills */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-[11px]">
          {['JavaScript', 'TypeScript', 'Python', 'JSX', 'TSX'].map((lang) => (
            <span
              key={lang}
              className="px-3 py-1.5 rounded-full border border-white/[0.06] bg-white/[0.02] text-gray-500 hover:text-green-400 hover:border-green-500/20 transition-all cursor-default"
            >
              {lang}
            </span>
          ))}
          <span className="px-3 py-1.5 text-gray-600 italic">more coming soon</span>
        </div>
      </div>
    </section>
  );
}

/* ── Power Gauge sub-component ─────────── */

function PowerGauge({
  label,
  watts,
  max,
  color,
  active,
}: {
  label: string;
  watts: number;
  max: number;
  color: 'green' | 'red';
  active: boolean;
}) {
  const pct = Math.round((watts / max) * 100);
  const barColor = color === 'green'
    ? 'bg-gradient-to-r from-green-500 to-emerald-400'
    : 'bg-gradient-to-r from-red-500/60 to-orange-500/60';
  const textColor = color === 'green' ? 'text-green-400' : 'text-red-400/60';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className={active ? 'text-gray-300' : 'text-gray-600'}>{label}</span>
        <span className={`font-mono font-medium ${textColor}`}>{watts}W</span>
      </div>
      <div className="h-1.5 w-full bg-white/[0.04] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/* ── Carbon Counter sub-component ──────── */

function CarbonCounter() {
  const [count, setCount] = useState(0);
  const ref = useRef(false);

  useEffect(() => {
    if (ref.current) return;
    ref.current = true;
    // Animate from 0 to a sample value
    const target = 0.42;
    const duration = 2000;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setCount(target * eased);
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, []);

  return (
    <div className="text-3xl font-bold font-mono text-emerald-400">
      {count.toFixed(2)}
      <span className="text-base text-emerald-500/50 ml-0.5">g</span>
    </div>
  );
}
