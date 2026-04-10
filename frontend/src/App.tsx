import { useState, useEffect, useCallback, useRef, type RefObject, type ChangeEvent } from 'react';
import {
  Activity,
  BarChart3,
  Bolt,
  Cpu,
  FolderSearch,
  Leaf,
  Search,
  Sparkles,
} from 'lucide-react';
import SearchModal from './components/SearchModal';
import HowItWorksSection from './components/HowItWorksSection';
import { api, type CarbonResponse, type HealthResponse } from './api';

export interface SearchEnergyEntry {
  query: string;
  savedCarbonG: number;
  savedPercent: number;
  localLatencyMs: number;
  cloudLatencyMs: number;
  timestamp: number;
}

function formatProviderLabel(provider: string | null | undefined) {
  if (provider === 'dml') return 'DirectML GPU';
  if (provider === 'cpu') return 'CPU Fallback';
  if (provider === 'mock') return 'Mock Fallback';
  return 'Unknown';
}

type DashboardSection = 'overview' | 'indexing' | 'how' | 'activity';

const NAV_ITEMS: Array<{ id: DashboardSection; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'indexing', label: 'Indexing' },
  { id: 'how', label: 'How It Works' },
  { id: 'activity', label: 'Search Activity' },
];

export default function App() {
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [carbon, setCarbon] = useState<CarbonResponse | null>(null);
  const [searchEnergyHistory, setSearchEnergyHistory] = useState<SearchEnergyEntry[]>([]);
  const [repoPath, setRepoPath] = useState('');
  const [isIndexing, setIsIndexing] = useState(false);
  const [indexMessage, setIndexMessage] = useState('');
  const [pickerMessage, setPickerMessage] = useState('');
  const [activeSection, setActiveSection] = useState<DashboardSection>('overview');
  const folderInputRef = useRef<HTMLInputElement>(null);

  const overviewRef = useRef<HTMLElement>(null);
  const indexingRef = useRef<HTMLElement>(null);
  const howRef = useRef<HTMLElement>(null);
  const activityRef = useRef<HTMLElement>(null);

  const refreshDashboard = useCallback(() => {
    Promise.all([api.health(), api.carbon()])
      .then(([healthData, carbonData]) => {
        setHealth(healthData);
        setCarbon(carbonData);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshDashboard();

    const pollInterval = setInterval(refreshDashboard, 5000);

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
  }, [refreshDashboard]);

  useEffect(() => {
    const sectionRefs: Record<DashboardSection, RefObject<HTMLElement>> = {
      overview: overviewRef,
      indexing: indexingRef,
      how: howRef,
      activity: activityRef,
    };

    const observers = NAV_ITEMS.map((item) => {
      const ref = sectionRefs[item.id];
      if (!ref.current) {
        return null;
      }
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveSection(item.id);
            }
          });
        },
        { rootMargin: '-25% 0px -65% 0px', threshold: 0.2 }
      );
      observer.observe(ref.current);
      return observer;
    });

    return () => {
      observers.forEach((observer) => observer?.disconnect());
    };
  }, []);

  const trackSearchEnergy = useCallback((entry: SearchEnergyEntry) => {
    setSearchEnergyHistory((prev) => [...prev, entry]);
  }, []);

  const handleSectionClick = (section: DashboardSection) => {
    setActiveSection(section);
    const sectionRefs: Record<DashboardSection, RefObject<HTMLElement>> = {
      overview: overviewRef,
      indexing: indexingRef,
      how: howRef,
      activity: activityRef,
    };
    sectionRefs[section].current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleIndexRepository = async () => {
    if (!repoPath.trim()) {
      setIndexMessage('Enter a local repository path first.');
      return;
    }

    setIsIndexing(true);
    setIndexMessage('Indexing in progress...');
    try {
      const response = await api.index(repoPath.trim());
      const indexed = response.stats.indexed;
      setIndexMessage(`Indexed ${indexed} chunks successfully.`);
      refreshDashboard();
    } catch (error: any) {
      setIndexMessage(error.message || 'Indexing failed. Check backend logs.');
    } finally {
      setIsIndexing(false);
    }
  };

  const handleRepoInputClick = async () => {
    try {
      const { directory } = await api.pickDirectory();
      setRepoPath(directory);
      setPickerMessage('Folder selected from system picker.');
      return;
    } catch {
      // Fallback to browser-based pickers if native picker is unavailable.
    }

    const picker = (window as Window & {
      showDirectoryPicker?: () => Promise<{ name: string; path?: string }>;
    }).showDirectoryPicker;

    if (!picker) {
      folderInputRef.current?.click();
      return;
    }

    try {
      const handle = await picker();
      const selectedPath = handle.path ?? handle.name;
      setRepoPath(selectedPath);

      if (handle.path) {
        setPickerMessage('Folder selected from file explorer.');
      } else {
        setPickerMessage(`Selected "${handle.name}". Browser security hides absolute paths, so paste full path manually if needed.`);
      }
    } catch (error: any) {
      if (error?.name !== 'AbortError') {
        setPickerMessage('Could not open folder picker. You can still type the path manually.');
      }
    }
  };

  const handleFolderFallbackChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) {
      return;
    }

    const firstFile = files[0] as File & { webkitRelativePath?: string };
    const rel = firstFile.webkitRelativePath || '';
    const folderName = rel.split('/')[0] || rel.split('\\')[0] || '';

    if (folderName) {
      setRepoPath(folderName);
      setPickerMessage(`Selected folder "${folderName}". Browser security hides absolute paths, so paste full path manually if needed.`);
    } else {
      setPickerMessage('Folder selected, but full path is hidden by browser security. Paste full path manually.');
    }

    e.target.value = '';
  };

  const energySaved = carbon?.report.energySavedPercent ?? 0;
  const carbonSaved = carbon?.report.carbonSavedG ?? 0;
  const totalQueries = health?.totalQueries ?? 0;
  const indexedChunks = health?.indexed ?? 0;
  const runtimeProviderLabel = formatProviderLabel(health?.provider);
  const indexProviderLabel = formatProviderLabel(health?.indexProvider);
  const recentSearches = [...searchEnergyHistory].slice(-8).reverse();
  const trendData = searchEnergyHistory.slice(-24);
  const trendMax = Math.max(...trendData.map((entry) => entry.savedCarbonG), 0.001);
  const trendPoints = trendData
    .map((entry, idx) => {
      const x = trendData.length === 1 ? 0 : (idx / (trendData.length - 1)) * 100;
      const y = 100 - (entry.savedCarbonG / trendMax) * 100;
      return `${x},${Math.min(100, Math.max(0, y))}`;
    })
    .join(' ');
  const averageLatencyWin = trendData.length
    ? trendData.reduce((sum, entry) => sum + (entry.cloudLatencyMs - entry.localLatencyMs), 0) / trendData.length
    : 0;

  return (
    <div className="dashboard-shell min-h-screen w-full">
      <div className="dashboard-atmosphere" />

      <div className="relative z-10 mx-auto flex w-full max-w-[1480px] gap-6 p-4 md:p-7">
        <div className="dashboard-sidebar-column">
          <div className="brand-wrap">
            <div className="brand-logo" aria-hidden>
              <div className="brand-logo-core" />
              <Leaf className="h-4 w-4 text-emerald-200" />
            </div>
            <div className="dashboard-brand">CodeLeaf Local</div>
          </div>

          <aside className="dashboard-sidebar">
            <nav className="space-y-2">
            {NAV_ITEMS.map((item) => {
              const Icon =
                item.id === 'overview'
                  ? BarChart3
                  : item.id === 'indexing'
                    ? FolderSearch
                    : item.id === 'how'
                      ? Sparkles
                      : Activity;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSectionClick(item.id)}
                  className={`dashboard-nav-btn ${activeSection === item.id ? 'active' : ''}`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
            </nav>

            <div className="mt-auto rounded-2xl border border-emerald-700/35 bg-emerald-950/30 p-4">
              <div className="flex items-center gap-2 text-emerald-300">
                <Leaf className="h-4 w-4" />
                <span className="text-sm font-semibold">Sustainability Snapshot</span>
              </div>
              <p className="mt-2 text-sm text-slate-300">
                {energySaved.toFixed(1)}% less energy and {carbonSaved.toFixed(2)}g CO2 avoided.
              </p>
            </div>
          </aside>
        </div>

        <main className="dashboard-main">
          <header className="dashboard-topbar">
            <div>
              <h1 className="text-2xl font-semibold text-slate-100">Dashboard</h1>
              <p className="mt-1 text-sm text-slate-400">Useful signals for indexing and semantic search performance.</p>
              <p className="mt-1 text-xs text-emerald-300/85">Local semantic search with lower energy cost</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="status-chip">
                <span className="live-dot" />
                {health?.offline ? 'Offline Secure' : 'Service Online'}
              </div>
              <button className="btn-primary flex items-center gap-2" onClick={() => setSearchOpen(true)}>
                <Search className="h-4 w-4" />
                Open Search
                <kbd className="search-shortcut">Ctrl K</kbd>
              </button>
            </div>
          </header>

          <section ref={overviewRef} className="dashboard-section">
            {health?.indexNeedsReindex && indexedChunks > 0 && (
              <article className="dashboard-card mb-5 border border-amber-500/25 bg-amber-500/[0.06] p-4 reveal">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-amber-300">Reindex recommended</div>
                    <p className="mt-1 text-sm text-slate-200">
                      This search index was built with {indexProviderLabel.toLowerCase()} embeddings or before provider tracking existed.
                      Reindex now to rebuild vectors with the active runtime: {runtimeProviderLabel}.
                    </p>
                  </div>
                  <button
                    onClick={handleIndexRepository}
                    className="rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-500/15"
                    disabled={isIndexing || !repoPath.trim()}
                  >
                    {isIndexing ? 'Reindexing...' : 'Reindex Now'}
                  </button>
                </div>
              </article>
            )}

            <div className="dashboard-metric-grid">
              <article className="dashboard-card metric-card reveal">
                <div className="metric-label">Indexed Chunks</div>
                <div className="metric-value">{indexedChunks.toLocaleString()}</div>
                <div className="metric-sub text-emerald-300">Code units ready for retrieval</div>
              </article>

              <article className="dashboard-card metric-card reveal" style={{ animationDelay: '80ms' }}>
                <div className="metric-label">Total Queries</div>
                <div className="metric-value">{totalQueries.toLocaleString()}</div>
                <div className="metric-sub text-cyan-300">Processed by local inference</div>
              </article>

              <article className="dashboard-card metric-card reveal" style={{ animationDelay: '160ms' }}>
                <div className="metric-label">Embedding Providers</div>
                <div className="mt-2 space-y-2 text-sm">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-slate-400">Runtime</span>
                    <span className="font-semibold text-amber-300">{runtimeProviderLabel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Index Built With</span>
                    <span className="font-semibold text-lime-300">{indexProviderLabel}</span>
                  </div>
                </div>
              </article>
            </div>

          </section>

          <section ref={indexingRef} className="dashboard-section">
            <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
              <article className="dashboard-card p-5 reveal">
                <div className="flex items-center gap-2 text-slate-100">
                  <FolderSearch className="h-5 w-5 text-emerald-300" />
                  <h2 className="text-lg font-semibold">Index Repository</h2>
                </div>
                <p className="mt-2 text-sm text-slate-400">
                  Add a local project path and index it to make semantic search results more accurate.
                </p>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    value={repoPath}
                    onChange={(e) => setRepoPath(e.target.value)}
                    className="search-input w-full sm:flex-1 px-4 py-3"
                    placeholder="C:/Users/you/Projects/my-repo"
                  />
                  <div className="flex flex-col gap-2 sm:w-[160px]">
                    <button onClick={handleRepoInputClick} className="btn-outline py-2 px-3 text-sm">
                      Choose Folder
                    </button>
                    <button onClick={handleIndexRepository} className="btn-primary py-2 px-3 text-sm" disabled={isIndexing}>
                      {isIndexing ? 'Indexing...' : 'Start Indexing'}
                    </button>
                  </div>
                </div>

                <input
                  ref={folderInputRef}
                  type="file"
                  className="hidden"
                  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                  // @ts-ignore webkitdirectory is supported by Chromium-based browsers.
                  webkitdirectory=""
                  directory=""
                  onChange={handleFolderFallbackChange}
                />

                {indexMessage && <p className="mt-3 text-sm text-slate-300">{indexMessage}</p>}
                {pickerMessage && <p className="mt-1 text-xs text-emerald-300/90">{pickerMessage}</p>}
              </article>

              <article className="dashboard-card p-5 reveal" style={{ animationDelay: '120ms' }}>
                <h3 className="text-base font-semibold text-slate-100">System Health</h3>
                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <span className="text-slate-400">Service</span>
                    <span className="text-slate-100">{health?.service ?? 'unknown'}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <span className="text-slate-400">Status</span>
                    <span className="text-emerald-300">{health?.status ?? 'offline'}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <span className="text-slate-400">Offline Mode</span>
                    <span className="text-slate-100">{health?.offline ? 'Enabled' : 'Unknown'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Version</span>
                    <span className="text-slate-100">{health?.version ?? '--'}</span>
                  </div>
                </div>
              </article>
            </div>

            <article className="dashboard-card mt-5 p-5 reveal" style={{ animationDelay: '180ms' }}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-100">Search Efficiency Trend</h2>
                  <p className="text-sm text-slate-400">Recent per-search carbon savings after indexing</p>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-600/30 bg-emerald-900/25 px-3 py-1 text-xs text-emerald-300">
                  <Activity className="h-3.5 w-3.5" />
                  {trendData.length} recent searches
                </div>
              </div>

              {trendData.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-white/10 bg-white/[0.01] px-4 py-10 text-center text-sm text-slate-500">
                  Run semantic searches to render the trend line.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="h-44 w-full rounded-xl border border-white/10 bg-gradient-to-b from-emerald-950/20 to-transparent p-3">
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
                      {[20, 40, 60, 80].map((line) => (
                        <line key={line} x1="0" y1={line} x2="100" y2={line} stroke="rgba(148,163,184,0.12)" strokeWidth="0.4" />
                      ))}
                      <polyline
                        fill="none"
                        stroke="rgba(52,211,153,0.95)"
                        strokeWidth="1.5"
                        points={trendPoints}
                      />
                      <polyline
                        fill="rgba(52,211,153,0.16)"
                        stroke="none"
                        points={`${trendPoints} 100,100 0,100`}
                      />
                    </svg>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-slate-500">Peak Savings</p>
                      <p className="mt-1 text-sm font-semibold text-emerald-300">{trendMax.toFixed(4)}g CO2</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-slate-500">Average Latency Win</p>
                      <p className="mt-1 text-sm font-semibold text-cyan-300">{averageLatencyWin.toFixed(0)}ms</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-slate-500">Last Search</p>
                      <p className="mt-1 truncate text-sm font-semibold text-slate-200">{trendData[trendData.length - 1]?.query}</p>
                    </div>
                  </div>
                </div>
              )}
            </article>
          </section>

          <section ref={howRef} className="dashboard-section">
            <HowItWorksSection />
          </section>

          <section ref={activityRef} className="dashboard-section">
            <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
              <article className="dashboard-card p-5 reveal">
                <div className="mb-3 flex items-center gap-2 text-slate-100">
                  <BarChart3 className="h-5 w-5 text-cyan-300" />
                  <h2 className="text-lg font-semibold">Recent Searches</h2>
                </div>

                <div className="overflow-hidden rounded-xl border border-white/5">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-900/70 text-slate-400">
                      <tr>
                        <th className="px-3 py-2 font-medium">Query</th>
                        <th className="px-3 py-2 font-medium">CO2 Saved</th>
                        <th className="px-3 py-2 font-medium">Latency Win</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentSearches.length === 0 && (
                        <tr>
                          <td colSpan={3} className="px-3 py-6 text-center text-slate-500">
                            No searches yet. Open Search to start collecting insights.
                          </td>
                        </tr>
                      )}
                      {recentSearches.map((entry) => (
                        <tr key={entry.timestamp} className="border-t border-white/5 text-slate-200">
                          <td className="max-w-[260px] truncate px-3 py-2">{entry.query}</td>
                          <td className="px-3 py-2 text-emerald-300">{entry.savedCarbonG.toFixed(3)}g</td>
                          <td className="px-3 py-2 text-cyan-300">
                            {(entry.cloudLatencyMs - entry.localLatencyMs).toFixed(0)}ms
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>

              <article className="dashboard-card p-5 reveal" style={{ animationDelay: '120ms' }}>
                <h3 className="text-base font-semibold text-slate-100">Operational Focus</h3>
                <ul className="mt-4 space-y-3 text-sm text-slate-300">
                  <li className="flex items-start gap-2">
                    <Sparkles className="mt-0.5 h-4 w-4 text-emerald-300" />
                    Keep repositories indexed weekly for fresher semantic recall.
                  </li>
                  <li className="flex items-start gap-2">
                    <Cpu className="mt-0.5 h-4 w-4 text-cyan-300" />
                    Monitor provider drift and inference latency after model updates.
                  </li>
                  <li className="flex items-start gap-2">
                    <Bolt className="mt-0.5 h-4 w-4 text-amber-300" />
                    Prioritize high-frequency query patterns to cut navigation time.
                  </li>
                </ul>
              </article>
            </div>
          </section>
        </main>
      </div>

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
