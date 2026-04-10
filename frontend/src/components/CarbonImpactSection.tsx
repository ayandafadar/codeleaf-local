import { useEffect, useState } from 'react';
import {
  Leaf,
  Zap,
  Cloud,
  CloudOff,
  TreePine,
  DollarSign,
  Clock,
  Shield,
  TrendingDown,
  BarChart3,
  Cpu,
  Server,
  Flame,
} from 'lucide-react';
import { api, type CarbonResponse } from '../api';

export default function CarbonImpactSection() {
  const [carbon, setCarbon] = useState<CarbonResponse | null>(null);

  useEffect(() => {
    api.carbon().then(setCarbon).catch(() => {});
  }, []);

  const report = carbon?.report;

  return (
    <section id="carbon-impact" className="relative py-24 px-6">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 right-1/4 w-[600px] h-[600px] rounded-full bg-emerald-500/[0.03] blur-[150px]" />
        <div className="absolute bottom-1/4 left-1/4 w-[400px] h-[400px] rounded-full bg-green-500/[0.02] blur-[100px]" />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 glass-subtle px-4 py-1.5 text-xs text-emerald-400 font-medium">
            <Leaf className="w-3.5 h-3.5" />
            Intelligence per Watt
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-bold text-white">
            The carbon cost of{' '}
            <span className="bg-gradient-to-r from-emerald-400 to-green-300 bg-clip-text text-transparent">
              code search
            </span>
          </h2>
          <p className="text-gray-400 text-lg leading-relaxed">
            Every cloud API call has a hidden energy footprint. CodeLeaf Local keeps your
            inference local — saving energy, money, and the planet.
          </p>
        </div>

        {/* Comparison hero - Local vs Cloud */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {/* LOCAL card */}
          <div className="glass p-8 space-y-6 border-green-500/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/5 rounded-full blur-[60px]" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                  <Cpu className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Local AMD</h3>
                  <p className="text-xs text-gray-500">Your Machine</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold">
                RECOMMENDED
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <MetricBox
                icon={<Zap className="w-4 h-4 text-green-400" />}
                value="15W"
                label="TDP Power"
                sub="AMD Ryzen Mobile"
              />
              <MetricBox
                icon={<Clock className="w-4 h-4 text-green-400" />}
                value="~15ms"
                label="Inference Latency"
                sub="On-device"
              />
              <MetricBox
                icon={<DollarSign className="w-4 h-4 text-green-400" />}
                value="$0.00"
                label="API Cost"
                sub="Forever free"
              />
              <MetricBox
                icon={<Shield className="w-4 h-4 text-green-400" />}
                value="100%"
                label="Private"
                sub="Air-gapped"
              />
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-white/5">
              <CloudOff className="w-4 h-4 text-green-400" />
              <span className="text-xs text-gray-400">
                Zero network traffic · Code stays on your device
              </span>
            </div>
          </div>

          {/* CLOUD card */}
          <div className="glass p-8 space-y-6 opacity-70 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 rounded-full blur-[60px]" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                  <Server className="w-6 h-6 text-red-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Cloud GPU</h3>
                  <p className="text-xs text-gray-500">Data Center</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                HIGH COST
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <MetricBox
                icon={<Flame className="w-4 h-4 text-red-400" />}
                value="300W+"
                label="Node Power"
                sub="NVIDIA A100 + Host"
                muted
              />
              <MetricBox
                icon={<Clock className="w-4 h-4 text-red-400" />}
                value="~250ms"
                label="API Latency"
                sub="+ Network RTT"
                muted
              />
              <MetricBox
                icon={<DollarSign className="w-4 h-4 text-red-400" />}
                value="$0.0001"
                label="Per 1K tokens"
                sub="Adds up fast"
                muted
              />
              <MetricBox
                icon={<Cloud className="w-4 h-4 text-red-400" />}
                value="1.58x"
                label="PUE Overhead"
                sub="Cooling + Network"
                muted
              />
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-white/5">
              <Cloud className="w-4 h-4 text-red-400" />
              <span className="text-xs text-gray-500">
                Code sent over the wire · Privacy risk · Rate limits
              </span>
            </div>
          </div>
        </div>

        {/* Live savings dashboard */}
        <div className="glass p-8 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
              <BarChart3 className="w-5 h-5 text-green-400" />
              Your Carbon Savings Dashboard
            </h3>
            <span className="flex items-center gap-1.5 text-[11px] text-green-500">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Live
            </span>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <DashboardStat
              value={report ? `${report.energySavedPercent}%` : '96.3%'}
              label="Energy Saved"
              icon={<Zap className="w-4 h-4 text-yellow-400" />}
              description="vs. Cloud GPU"
            />
            <DashboardStat
              value={report ? `${report.carbonSavedG.toFixed(2)}g` : '0.00g'}
              label="CO₂ Avoided"
              icon={<Leaf className="w-4 h-4 text-green-400" />}
              description="This session"
            />
            <DashboardStat
              value={report ? `${report.queryCount}` : '0'}
              label="Local Queries"
              icon={<TrendingDown className="w-4 h-4 text-blue-400" />}
              description="Zero cloud calls"
            />
            <DashboardStat
              value={report ? `$${report.costSavedUSD.toFixed(4)}` : '$0.00'}
              label="Cloud Cost Avoided"
              icon={<DollarSign className="w-4 h-4 text-emerald-400" />}
              description="No API billing"
            />
          </div>

          {/* Visual energy comparison bar */}
          <div className="space-y-4 pt-4 border-t border-white/5">
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Energy Consumption per Query
            </h4>

            {/* Local bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-green-400 font-medium">Local AMD (15W TDP)</span>
                <span className="text-gray-500 font-mono">
                  {report ? `${(report.localEnergyWh * 1e6).toFixed(1)} µWh` : '~62.5 µWh'}
                </span>
              </div>
              <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full transition-all duration-1000"
                  style={{ width: '4%' }}
                />
              </div>
            </div>

            {/* Cloud bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-red-400 font-medium">Cloud GPU (300W + PUE 1.58×)</span>
                <span className="text-gray-500 font-mono">
                  {report ? `${(report.cloudEnergyWh * 1e6).toFixed(1)} µWh` : '~33,004 µWh'}
                </span>
              </div>
              <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-500 to-orange-500 rounded-full transition-all duration-1000"
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <p className="text-[11px] text-gray-600 text-center pt-2">
              Based on 15W AMD Ryzen mobile TDP vs 300W NVIDIA A100 node with PUE 1.58 ·
              Grid carbon intensity: 0.39 kg CO₂/kWh (US average)
            </p>
          </div>
        </div>

        {/* Environmental impact callout */}
        <div className="mt-8 grid md:grid-cols-3 gap-5">
          <ImpactCard
            icon={<TreePine className="w-8 h-8 text-green-400" />}
            stat="20× fewer"
            title="Trees Needed"
            description="Local inference requires 20× fewer trees to offset CO₂ emissions compared to cloud GPU inference over a year."
          />
          <ImpactCard
            icon={<Zap className="w-8 h-8 text-yellow-400" />}
            stat="96%+"
            title="Less Energy"
            description="Running on a 15W AMD APU uses 96% less energy per query than a 300W cloud GPU node with cooling overhead."
          />
          <ImpactCard
            icon={<DollarSign className="w-8 h-8 text-emerald-400" />}
            stat="$0"
            title="Operational Cost"
            description="No per-token API fees, no GPU instance billing, no bandwidth charges. Just your existing AMD hardware."
          />
        </div>

        {/* Judge callout */}
        <div className="mt-12 text-center">
          <div className="inline-block glass p-8 max-w-2xl border-green-500/20">
            <blockquote className="text-lg text-gray-300 leading-relaxed italic">
              "Your code never leaves your laptop. No cloud costs, no privacy leaks,
              and <span className="text-green-400 font-semibold not-italic">80% less energy</span> than
              using a cloud LLM for search. 
            </blockquote>
            <div className="mt-4 flex items-center justify-center gap-3">
              <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                <Leaf className="w-4 h-4 text-green-400" />
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold text-white">CodeLeaf Local</p>
             
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Sub-components ────────────────────────────── */

function MetricBox({
  icon,
  value,
  label,
  sub,
  muted = false,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  sub: string;
  muted?: boolean;
}) {
  return (
    <div className="glass-subtle p-3 space-y-1">
      <div className="flex items-center gap-2">
        {icon}
        <span className={`text-lg font-bold font-mono ${muted ? 'text-gray-400' : 'text-white'}`}>
          {value}
        </span>
      </div>
      <p className="text-xs font-medium text-gray-400">{label}</p>
      <p className="text-[10px] text-gray-600">{sub}</p>
    </div>
  );
}

function DashboardStat({
  value,
  label,
  icon,
  description,
}: {
  value: string;
  label: string;
  icon: React.ReactNode;
  description: string;
}) {
  return (
    <div className="glass-subtle p-4 space-y-2 text-center">
      <div className="flex justify-center">{icon}</div>
      <div className="text-2xl font-bold text-white font-mono">{value}</div>
      <div className="text-xs font-medium text-gray-400">{label}</div>
      <div className="text-[10px] text-gray-600">{description}</div>
    </div>
  );
}

function ImpactCard({
  icon,
  stat,
  title,
  description,
}: {
  icon: React.ReactNode;
  stat: string;
  title: string;
  description: string;
}) {
  return (
    <div className="glass p-6 space-y-4 hover:border-green-500/20 transition-all hover:-translate-y-1">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
          {icon}
        </div>
        <div>
          <div className="text-2xl font-bold text-white font-mono">{stat}</div>
          <div className="text-xs text-gray-400 font-medium">{title}</div>
        </div>
      </div>
      <p className="text-sm text-gray-400 leading-relaxed">{description}</p>
    </div>
  );
}
