import { Search, Cpu, Leaf } from 'lucide-react';

interface NavbarProps {
  onSearchClick: () => void;
  indexed: number;
  provider: string;
}

export default function Navbar({ onSearchClick, indexed, provider }: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 flex justify-center px-4 pt-4">
      <nav className="glass-nav flex items-center gap-2 px-3 py-2 max-w-4xl w-full">
        {/* Logo */}
        <div className="flex items-center gap-2 px-3">
          <Leaf className="w-5 h-5 text-green-400" />
          <span className="font-semibold text-sm text-green-300 tracking-wide">
            CodeLeaf Local
          </span>
        </div>

        {/* Nav items */}
        <div className="hidden md:flex items-center gap-1 ml-auto">
          <NavLink label="Features" href="#features" />
          <NavLink label="How It Works" href="#how-it-works" />
          <NavLink label="Carbon Impact" href="#carbon-impact" />
        </div>

        {/* Search button */}
        <button
          onClick={onSearchClick}
          className="ml-auto md:ml-4 flex items-center gap-2 px-3 py-1.5 rounded-lg
                     bg-white/5 border border-white/10 hover:border-green-500/30
                     transition-all text-sm text-gray-400 hover:text-green-300"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Search code...</span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5
                         rounded bg-white/5 text-[10px] font-mono text-gray-500">
            ⌘K
          </kbd>
        </button>

        {/* Status indicator */}
        <div className="flex items-center gap-1.5 px-3">
          <div className={`w-2 h-2 rounded-full ${indexed > 0 ? 'bg-green-400 pulse-ring' : 'bg-gray-600'}`} />
          <span className="text-[11px] text-gray-500 hidden lg:inline">
            {provider === 'dml' ? 'DirectML GPU' : provider === 'cpu' ? 'CPU' : 'Ready'}
          </span>
        </div>
      </nav>
    </header>
  );
}

function NavLink({ label, href }: { label: string; href: string }) {
  const handleClick = () => {
    const el = document.querySelector(href);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <button
      onClick={handleClick}
      className="px-3 py-1.5 text-sm text-gray-400 hover:text-green-300 transition-colors rounded-lg hover:bg-white/5"
    >
      {label}
    </button>
  );
}
