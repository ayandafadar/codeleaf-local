import { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import FeaturesSection from './components/FeaturesSection';
import HowItWorksSection from './components/HowItWorksSection';
import CarbonImpactSection from './components/CarbonImpactSection';
import SearchModal from './components/SearchModal';
import StatsBar from './components/StatsBar';
import EnergyGraph from './components/EnergyGraph';
import { api, type HealthResponse } from './api';

export interface SearchEnergyEntry {
  query: string;
  savedCarbonG: number;
  savedPercent: number;
  localLatencyMs: number;
  cloudLatencyMs: number;
  timestamp: number;
}

export default function App() {
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [searchEnergyHistory, setSearchEnergyHistory] = useState<SearchEnergyEntry[]>([]);

  const refreshHealth = useCallback(() => {
    api.health().then(setHealth).catch(() => {});
  }, []);

  useEffect(() => {
    refreshHealth();

    // Poll health every 5 seconds for real-time updates
    const pollInterval = setInterval(refreshHealth, 5000);

    // Keyboard shortcut: Cmd/Ctrl + K to open search
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      clearInterval(pollInterval);
    };
  }, [refreshHealth]);

  const trackSearchEnergy = useCallback((entry: SearchEnergyEntry) => {
    setSearchEnergyHistory((prev) => [...prev, entry]);
  }, []);

  return (
    <div className="relative min-h-screen w-full">
      {/* Atmospheric background */}
      <div className="hero-bg" />

      {/* Content */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar
          onSearchClick={() => setSearchOpen(true)}
          indexed={health?.indexed ?? 0}
          provider={health?.provider ?? ''}
        />

        <HeroSection
          onSearchClick={() => setSearchOpen(true)}
          health={health}
          onIndexComplete={refreshHealth}
        />

        <FeaturesSection />

        <HowItWorksSection />

        <CarbonImpactSection />

        <EnergyGraph history={searchEnergyHistory} />

        <StatsBar health={health} />
      </div>

      {/* Search Modal (Command Palette) */}
      {isSearchOpen && (
        <SearchModal
          onClose={() => setSearchOpen(false)}
          onSearchComplete={trackSearchEnergy}
          energyHistory={searchEnergyHistory}
        />
      )}
    </div>
  );
}
