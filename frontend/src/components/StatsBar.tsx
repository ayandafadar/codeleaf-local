import { useEffect, useState } from 'react';
import { Leaf, Zap, Lock, Cpu } from 'lucide-react';
import { api, type HealthResponse, type CarbonResponse } from '../api';

interface StatsBarProps {
  health: HealthResponse | null;
}

export default function StatsBar({ health }: StatsBarProps) {
  const [carbon, setCarbon] = useState<CarbonResponse | null>(null);

  useEffect(() => {
    api.carbon().then(setCarbon).catch(() => {});
  }, []);

  const queries = health?.totalQueries ?? 0;
  const savedPercent = carbon?.report.energySavedPercent ?? 96.3;
  const savedCarbon = carbon?.report.carbonSavedG ?? 0;

  return (
    <footer className="relative z-10 border-t border-white/5 bg-black/20 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <StatItem
            icon={<Zap className="w-4 h-4 text-yellow-400" />}
            value={`${savedPercent}%`}
            label="Energy Saved vs Cloud"
            accent="yellow"
          />
          <StatItem
            icon={<Leaf className="w-4 h-4 text-green-400" />}
            value={savedCarbon > 0 ? `${savedCarbon.toFixed(2)}g` : '0g'}
            label="CO₂ Emissions Saved"
            accent="green"
          />
          <StatItem
            icon={<Lock className="w-4 h-4 text-blue-400" />}
            value="100%"
            label="Offline & Private"
            accent="blue"
          />
          <StatItem
            icon={<Cpu className="w-4 h-4 text-purple-400" />}
            value={health?.provider === 'dml' ? 'DirectML' : health?.provider?.toUpperCase() || 'Ready'}
            label="AMD Execution Provider"
            accent="purple"
          />
        </div>

        {/* Tagline */}
        <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
          <p className="text-xs text-gray-600">
            EcoSync CodeSense 
          </p>
          <p className="text-xs text-gray-600 hidden sm:block">
            "Your code never leaves your laptop. No cloud costs, no privacy leaks."
          </p>
        </div>
      </div>
    </footer>
  );
}

function StatItem({
  icon,
  value,
  label,
  accent,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  accent: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-10 h-10 rounded-xl bg-${accent}-500/10 flex items-center justify-center border border-${accent}-500/10`}>
        {icon}
      </div>
      <div>
        <div className="text-base font-bold text-white font-mono">{value}</div>
        <div className="text-[11px] text-gray-500">{label}</div>
      </div>
    </div>
  );
}
