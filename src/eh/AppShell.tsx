import React from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { Sparkles, Lock, ShieldAlert } from 'lucide-react';
import { useApp } from './AppContext';
import { Navbar, type NavNotification } from './components/Navbar';
import { Footer } from './components/Footer';
import { PassClaimModal } from './components/PassClaimModal';
import { EventDetailsModal } from './components/EventDetailsModal';
import { FeedbackModal } from './components/FeedbackModal';
import { SettingsModal } from './components/SettingsModal';

export function AppShell({ children }: { children: React.ReactNode }) {
  const app = useApp();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const active = path === '/' ? 'home' : path === '/events/thanganat-5' ? 'details' : path.startsWith('/events') ? 'explore' : path.startsWith('/auth') ? 'login' : (path.slice(1).split('/')[0] || 'home');
  const notifications: NavNotification[] = [
    ...(app.userId && !app.isVerified
      ? [{ id: 'verify-email', title: 'Verify your email', body: 'Confirm your email to book passes and save events.' }]
      : []),
    ...app.passes.map((p) => ({
      id: `pass-${p.passId}`,
      title: 'Pass confirmed',
      body: `${p.eventTitle} · ${p.dateStr}, ${p.timeStr}`,
    })),
  ];
  return (
    <div className="min-h-screen bg-[#fbfbf9] text-[#111116] flex flex-col font-sans selection:bg-[#fed65b]/40 transition-colors duration-200">
      {app.toast && (
        <div className="fixed top-20 right-6 z-50 bg-[#111116] text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-semibold border border-[#d4af37]/40">
          <Sparkles className="w-4 h-4 text-[#fed65b]" />
          <span>{app.toast}</span>
        </div>
      )}
      <Navbar
        activeView={active as any}
        onNavigate={app.navigateView}
        activePassCount={app.passes.length}
        wishlistCount={app.wishlistIds.length}
        userProfile={app.userProfile}
        isAdmin={app.isAdmin}
        notifications={notifications}
        onLogout={() => void app.logout()}
        onOpenFeedback={() => (app.userId ? app.setFeedbackOpen(true) : app.navigateView('login'))}
        onOpenSettings={() => app.setSettingsOpen(true)}
        theme={app.theme}
        onToggleTheme={app.toggleTheme}
      />
      {app.userId && !app.isVerified && (
        <div className="bg-amber-50 border-b border-[#d4af37]/40 text-[#7b5800] text-xs font-semibold px-4 py-2 text-center">
          Your account isn't fully verified yet.{' '}
          <Link to="/verify" className="underline font-bold">Verify your email</Link> to book passes and save events.
        </div>
      )}
      <div className="flex-1">{children}</div>
      <EventDetailsModal event={app.detailEvent} onClose={app.closeEventDetails} onBookPass={app.bookFromDetails} />
      <PassClaimModal
        isOpen={!!app.claimEvent}
        onClose={app.closeClaim}
        event={app.claimEvent}
        onBook={app.bookEvent}
        onPassClaimed={(p) => app.showToast(`Pass for "${p.eventTitle}" generated successfully!`)}
        onViewPasses={() => { app.closeClaim(); app.navigateView('passes'); }}
        userProfile={app.userProfile}
      />
      <FeedbackModal
        isOpen={app.feedbackOpen}
        onClose={() => app.setFeedbackOpen(false)}
        onSubmitFeedback={(f) => app.showToast(`Feedback received for ${f.category}! Thank you.`)}
        userName={app.userProfile.name}
        userRoll={app.userProfile.rollNumber}
      />
      <SettingsModal
        isOpen={app.settingsOpen}
        onClose={() => app.setSettingsOpen(false)}
        onSavePreferences={() => app.showToast('Preferences saved on this device.')}
      />
      <Footer onNavigate={app.navigateView} />
    </div>
  );
}

/** Client-side gate for signed-in pages. Server data is separately protected by RLS. */
export function RequireAuth({ children, admin, verified }: { children: React.ReactNode; admin?: boolean; verified?: boolean }) {
  const app = useApp();
  if (!app.ready) return <div className="min-h-[60vh] flex items-center justify-center text-xs text-[#62626e]">Loading…</div>;
  if (!app.userId) {
    return (
      <Gate icon={Lock} title="Sign in required" text="Please sign in to your EventHive account to continue.">
        <Link to="/auth" className="bg-gold-gradient text-white px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-gold-glow">Sign In</Link>
      </Gate>
    );
  }
  if (admin && !app.isAdmin) {
    return (
      <Gate icon={ShieldAlert} title="Admin access required" text="This account is not authorized to open the admin panel. Sign in with the approved admin account.">
        <Link to="/auth" className="bg-gold-gradient text-white px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-gold-glow">Sign in with another account</Link>
      </Gate>
    );
  }
  if (verified && !app.isVerified) {
    return (
      <Gate icon={ShieldAlert} title="Verification pending" text="Verify your email address to unlock this page.">
        <Link to="/verify" className="bg-[#111116] text-white px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider">Verify Now</Link>
      </Gate>
    );
  }
  return <>{children}</>;
}

function Gate({ icon: Icon, title, text, children }: { icon: any; title: string; text: string; children: React.ReactNode }) {
  return (
    <main className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="bg-white border border-[#e8e5dc] rounded-3xl p-8 max-w-md w-full text-center space-y-4 shadow-card-elevated">
        <div className="w-14 h-14 rounded-2xl bg-[#fed65b]/20 border border-[#d4af37]/40 text-[#7b5800] flex items-center justify-center mx-auto"><Icon className="w-7 h-7" /></div>
        <h1 className="font-serif text-2xl font-bold">{title}</h1>
        <p className="text-sm text-[#62626e]">{text}</p>
        {children}
      </div>
    </main>
  );
}
