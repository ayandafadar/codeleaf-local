import { X, CheckCircle, Cpu, FileCode, Leaf } from 'lucide-react';
import type { IndexResponse } from '../api';

interface IndexModalProps {
  result: IndexResponse;
  onClose: () => void;
}

export default function IndexModal({ result, onClose }: IndexModalProps) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass w-full max-w-md mx-4 p-6 space-y-5 animate-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-400" />
            <h2 className="font-semibold text-white">Indexing Complete</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/5 text-gray-500 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard
            icon={<FileCode className="w-4 h-4 text-green-400" />}
            value={result.stats.totalFiles}
            label="Files Scanned"
          />
          <StatCard
            icon={<Cpu className="w-4 h-4 text-blue-400" />}
            value={result.stats.indexed}
            label="Chunks Indexed"
          />
          <StatCard
            icon={<Leaf className="w-4 h-4 text-emerald-400" />}
            value={`${result.carbon.energySavedPercent}%`}
            label="Energy Saved"
          />
        </div>

        {/* Languages */}
        <div className="space-y-2">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">
            Languages Detected
          </h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(result.stats.languages).map(([lang, count]) => (
              <span
                key={lang}
                className="glass-subtle px-3 py-1 text-xs font-medium text-green-300"
              >
                {lang} ({count})
              </span>
            ))}
          </div>
        </div>

        {/* Provider */}
        <div className="glass-subtle p-3 flex items-center gap-3">
          <Cpu className="w-4 h-4 text-green-400" />
          <div>
            <p className="text-xs font-medium text-white">
              Execution Provider: {result.stats.provider.toUpperCase()}
            </p>
            <p className="text-[10px] text-gray-500">
              {result.stats.provider === 'dml'
                ? 'AMD DirectML hardware acceleration active'
                : result.stats.provider === 'cpu'
                ? 'CPU mode — install DirectML for GPU acceleration'
                : 'Mock mode — install onnxruntime-node for real embeddings'}
            </p>
          </div>
        </div>

        <button onClick={onClose} className="btn-primary w-full">
          Start Searching
        </button>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string | number;
  label: string;
}) {
  return (
    <div className="glass-subtle p-3 text-center space-y-1">
      <div className="flex justify-center">{icon}</div>
      <div className="text-lg font-bold text-white font-mono">{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  );
}
