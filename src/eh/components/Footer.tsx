import React from 'react';

interface FooterProps {
  onNavigate: (view: 'home' | 'explore' | 'details' | 'passes' | 'profile' | 'login' | 'wishlist') => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const links: { label: string; view: 'home' | 'explore' | 'passes' | 'wishlist' }[] = [
    { label: 'Home', view: 'home' },
    { label: 'Explore', view: 'explore' },
    { label: 'My Passes', view: 'passes' },
    { label: 'Wishlist', view: 'wishlist' },
  ];

  return (
    <footer className="bg-[#f6f4ee] border-t border-[#e8e5dc] mt-16 py-8 text-[#2d2d34]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-center sm:text-left">
          <div className="font-serif text-lg font-bold text-[#111116]">
            eventhive<span className="text-[#d4af37]">.in</span>
          </div>
          <div className="text-xs text-[#62626e]">Swaminarayan University</div>
        </div>

        <nav className="flex items-center gap-5 text-sm">
          {links.map((l) => (
            <button
              key={l.view}
              onClick={() => { onNavigate(l.view); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="text-[#2d2d34] hover:text-[#7b5800] transition-colors"
            >
              {l.label}
            </button>
          ))}
        </nav>

        <p className="text-xs text-[#62626e]">© {new Date().getFullYear()} EventHive</p>
      </div>
    </footer>
  );
};
