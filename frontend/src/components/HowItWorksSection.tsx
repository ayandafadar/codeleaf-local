import {
  FolderOpen,
  FileCode,
  Cpu,
  Database,
  Search,
  BarChart3,
  ArrowRight,
  CheckCircle,
  ChevronRight,
} from 'lucide-react';

const steps = [
  {
    number: '01',
    icon: <FolderOpen className="w-7 h-7" />,
    title: 'Connect a Repository',
    description:
      'Start with either a local project path or a Git URL. CodeLeaf Local prepares the repo and recursively discovers all JavaScript, TypeScript, TSX, and Python files while skipping build artifacts.',
    details: [
      'Supports local folders and hosted Git repositories',
      'Recursive directory traversal',
      'Smart ignore patterns (node_modules, dist, .git)',
      'Supports monorepos & nested projects',
    ],
    color: 'green',
  },
  {
    number: '02',
    icon: <FileCode className="w-7 h-7" />,
    title: 'Tree-Sitter Code Chunking',
    description:
      'Each file is parsed with Tree-sitter to extract meaningful AST nodes — functions, classes, methods, type definitions. No naive line splitting; every chunk is a complete semantic unit.',
    details: [
      'AST-level function/class extraction',
      'Preserves code structure & context',
      'Falls back to 30-line chunks for edge cases',
    ],
    color: 'blue',
  },
  {
    number: '03',
    icon: <Cpu className="w-7 h-7" />,
    title: 'DirectML-Accelerated Embedding',
    description:
      'Each code chunk is embedded into a 384-dimensional vector using a quantized MiniLM model running through onnxruntime-node with DirectML when GPU acceleration is available, and falling back cleanly when it is not.',
    details: [
      'all-MiniLM-L6-v2 (quantized ONNX)',
      'DirectML execution provider for compatible Windows GPUs',
      'Mean-pooled + L2-normalized vectors',
    ],
    color: 'red',
  },
  {
    number: '04',
    icon: <Database className="w-7 h-7" />,
    title: 'LanceDB Vector Storage',
    description:
      'Vectors and metadata are stored in a local LanceDB table — a columnar vector database optimized for fast approximate nearest-neighbor search. No cloud. No credentials.',
    details: [
      'Local columnar storage on disk',
      'Sub-millisecond vector lookups',
      'Persists across sessions automatically',
    ],
    color: 'purple',
  },
  {
    number: '05',
    icon: <Search className="w-7 h-7" />,
    title: 'Semantic Search Query',
    description:
      'Type a natural language question — "find the rate limiter middleware" — and it\'s embedded with the same model, then matched against your indexed vectors via cosine similarity.',
    details: [
      'Natural language → vector in ~15ms',
      'Cosine similarity ranking',
      'Hybrid re-ranking improves relevance',
    ],
    color: 'amber',
  },
  {
    number: '06',
    icon: <BarChart3 className="w-7 h-7" />,
    title: 'Results + Carbon Report',
    description:
      'Results are returned with similarity scores and syntax highlighting. Every query also calculates how much energy and CO₂ you saved vs. running the same search on a cloud GPU cluster.',
    details: [
      'Ranked results with % match scores',
      'Syntax-highlighted code previews',
      'Real-time carbon savings tracking',
    ],
    color: 'emerald',
  },
];

const colorMap: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  green:   { bg: 'bg-green-500/10',   border: 'border-green-500/20',   text: 'text-green-400',   glow: 'shadow-green-500/10' },
  blue:    { bg: 'bg-blue-500/10',    border: 'border-blue-500/20',    text: 'text-blue-400',    glow: 'shadow-blue-500/10' },
  red:     { bg: 'bg-red-500/10',     border: 'border-red-500/20',     text: 'text-red-400',     glow: 'shadow-red-500/10' },
  purple:  { bg: 'bg-purple-500/10',  border: 'border-purple-500/20',  text: 'text-purple-400',  glow: 'shadow-purple-500/10' },
  amber:   { bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   text: 'text-amber-400',   glow: 'shadow-amber-500/10' },
  emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400', glow: 'shadow-emerald-500/10' },
};

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="relative py-24 px-6">
      {/* Background accent */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-green-500/20 to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-green-500/20 to-transparent" />
      </div>

      <div className="relative max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-20 space-y-4">
          <div className="inline-flex items-center gap-2 glass-subtle px-4 py-1.5 text-xs text-green-400 font-medium">
            <ArrowRight className="w-3.5 h-3.5" />
            The Pipeline
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-bold text-white">
            How{' '}
            <span className="bg-gradient-to-r from-green-400 to-emerald-300 bg-clip-text text-transparent">
              CodeLeaf Local
            </span>{' '}
            works
          </h2>
          <p className="text-gray-400 text-lg leading-relaxed">
            From source code to ranked semantic results in six steps.
            Works with local paths and hosted Git indexing flows.
          </p>
        </div>

        {/* Steps - timeline layout */}
        <div className="relative">
          {/* Vertical connector line */}
          <div className="absolute left-8 md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-green-500/30 via-green-500/10 to-transparent hidden md:block" />

          <div className="space-y-8 md:space-y-0">
            {steps.map((step, idx) => {
              const colors = colorMap[step.color];
              const isEven = idx % 2 === 0;

              return (
                <div
                  key={idx}
                  className={`relative md:flex items-start gap-8 md:py-8 ${
                    isEven ? 'md:flex-row' : 'md:flex-row-reverse'
                  }`}
                >
                  {/* Step number circle on the timeline */}
                  <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 z-10">
                    <div
                      className={`w-14 h-14 rounded-full ${colors.bg} border-2 ${colors.border} flex items-center justify-center ${colors.text} font-mono font-bold text-sm shadow-lg ${colors.glow}`}
                    >
                      {step.number}
                    </div>
                  </div>

                  {/* Card */}
                  <div
                    className={`md:w-[calc(50%-3.5rem)] ${
                      isEven ? 'md:mr-auto md:pr-8' : 'md:ml-auto md:pl-8'
                    }`}
                  >
                    <div className="glass p-6 space-y-4 hover:border-green-500/20 transition-all duration-300 group">
                      {/* Mobile step number */}
                      <div className="flex items-center gap-3 md:hidden mb-2">
                        <div
                          className={`w-10 h-10 rounded-full ${colors.bg} border ${colors.border} flex items-center justify-center ${colors.text} font-mono font-bold text-xs`}
                        >
                          {step.number}
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-600" />
                      </div>

                      {/* Icon + Title */}
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-12 h-12 rounded-xl ${colors.bg} border ${colors.border} flex items-center justify-center ${colors.text} group-hover:scale-110 transition-transform`}
                        >
                          {step.icon}
                        </div>
                        <h3 className="text-lg font-semibold text-white flex-1">
                          {step.title}
                        </h3>
                      </div>

                      {/* Description */}
                      <p className="text-sm text-gray-400 leading-relaxed">
                        {step.description}
                      </p>

                      {/* Detail bullets */}
                      <ul className="space-y-2 pt-2 border-t border-white/5">
                        {step.details.map((detail, dIdx) => (
                          <li
                            key={dIdx}
                            className="flex items-start gap-2 text-xs text-gray-500"
                          >
                            <CheckCircle className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${colors.text} opacity-60`} />
                            {detail}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Architecture diagram - simplified */}
        <div className="mt-20 glass p-8">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-6 text-center">
            System Architecture
          </h3>
          <div className="flex flex-col md:flex-row items-center justify-center gap-3 md:gap-0">
            {[
              { label: 'Source Code', sub: '.ts .js .py', icon: <FileCode className="w-5 h-5" /> },
              { label: 'Tree-Sitter', sub: 'AST Parser', icon: <FileCode className="w-5 h-5" /> },
              { label: 'MiniLM + DML', sub: 'DirectML GPU', icon: <Cpu className="w-5 h-5" /> },
              { label: 'LanceDB', sub: 'Vector Store', icon: <Database className="w-5 h-5" /> },
              { label: 'Search API', sub: 'Express.js', icon: <Search className="w-5 h-5" /> },
            ].map((node, i, arr) => (
              <div key={i} className="flex items-center gap-3">
                <div className="glass-subtle px-4 py-3 text-center min-w-[120px] group hover:border-green-500/20 transition-all">
                  <div className="flex justify-center mb-2 text-green-400 group-hover:scale-110 transition-transform">
                    {node.icon}
                  </div>
                  <div className="text-xs font-semibold text-white">{node.label}</div>
                  <div className="text-[10px] text-gray-600">{node.sub}</div>
                </div>
                {i < arr.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-green-500/40 shrink-0 hidden md:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
