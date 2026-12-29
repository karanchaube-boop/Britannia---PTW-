import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Plus, Activity, Archive, BookOpen, WifiOff, LogIn, LogOut } from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from './firebase';
import { subscribeLivePermits } from './services/permitService';
import type { PermitEvidence, PermitRecord, PermitType } from './types/permit';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiveDashboard } from './components/LiveDashboard';
import { CreatePermitForm } from './components/CreatePermitForm';
import { HistoryArchive } from './components/HistoryArchive';
import { PermitDetailView } from './components/PermitDetailView';
import { PermitStandards } from './components/PermitStandards';
import { ClosePermitModal } from './components/ClosePermitModal';
import { PermitIssuedModal } from './components/PermitIssuedModal';
import { BritanniaLogo } from './components/BritanniaLogo';

type AppView = 'dashboard' | 'create' | 'history' | 'standards' | 'detail';

function AppShell() {
  const [view, setView] = useState<AppView>('dashboard');
  const [createPresetType, setCreatePresetType] = useState<PermitType>('general');
  const [permits, setPermits] = useState<PermitRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPermit, setSelectedPermit] = useState<PermitRecord | null>(null);
  const [closingPermit, setClosingPermit] = useState<PermitRecord | null>(null);
  const [issuedConfirmation, setIssuedConfirmation] = useState<{
    permit: PermitRecord;
    evidence: { loto: PermitEvidence; area: PermitEvidence };
  } | null>(null);
  const [offlineBanner, setOfflineBanner] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [returnView, setReturnView] = useState<'dashboard' | 'history'>('dashboard');
  const [toast, setToast] = useState<string | null>(null);

  const isAdmin = Boolean(
    currentUser?.emailVerified && currentUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  );

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setCurrentUser(u);
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    testFirestoreConnection().then((res) => {
      if (res.offline) setOfflineBanner(true);
    });

    const unsub = subscribeLivePermits(
      (data) => {
        setPermits(data);
        setLoading(false);
        setFeedError(null);
      },
      (err) => {
        setLoading(false);
        setFeedError(err.message);
      },
    );

    return unsub;
  }, []);

  // Keep selectedPermit synced if live snapshot updates it
  useEffect(() => {
    if (!selectedPermit) return;
    const fresh = permits.find((p) => p.id === selectedPermit.id);
    if (fresh) {
      setSelectedPermit(fresh);
    }
  }, [permits, selectedPermit]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  function handleOpenCreate(preset: PermitType = 'general') {
    setCreatePresetType(preset);
    setView('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenDetail(permit: PermitRecord, from: 'dashboard' | 'history') {
    setReturnView(from);
    setSelectedPermit(permit);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f9] text-slate-900">
      {/* Top Bar Contract: 1-row, 3 zones (wordmark — nav links — 1 primary CTA) */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="flex items-center gap-3 shrink-0 cursor-pointer bg-white py-1"
          >
            <BritanniaLogo className="h-9 sm:h-10" />
            <span className="hidden sm:inline-block h-6 w-px bg-slate-200" aria-hidden="true" />
            <span className="hidden xl:inline text-base font-bold font-display tracking-tight text-slate-900 whitespace-nowrap">
              Digital Permit to Work System
            </span>
            <span className="hidden sm:inline xl:hidden text-sm font-bold font-display tracking-tight text-slate-900 whitespace-nowrap">
              Digital PTW System
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setView('dashboard')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                view === 'dashboard'
                  ? 'text-[#0052cc] border-[#0052cc]'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Live Dashboard
            </button>
            <button
              type="button"
              onClick={() => setView('history')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                view === 'history'
                  ? 'text-[#0052cc] border-[#0052cc]'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              History & Archive
            </button>
            <button
              type="button"
              onClick={() => setView('standards')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                view === 'standards'
                  ? 'text-[#0052cc] border-[#0052cc]'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Permit Standards
            </button>
          </nav>

          <button
            type="button"
            onClick={() => handleOpenCreate('general')}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-[#0052cc] hover:bg-[#003e99] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Permit
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-10">
        {offlineBanner && (
          <div className="no-print mb-4 flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-md px-4 py-2.5 text-xs text-amber-900">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>Database appears offline. Check connection and refresh to sync permits.</span>
          </div>
        )}

        {feedError && (
          <div className="no-print mb-4 bg-red-50 border border-red-200 rounded-md px-4 py-2.5 text-xs text-red-800 break-words">
            Unable to sync live permits: {feedError}
          </div>
        )}

        {view === 'dashboard' && (
          <LiveDashboard
            permits={permits}
            loading={loading}
            onCreateNew={handleOpenCreate}
            onViewPermit={(p) => handleOpenDetail(p, 'dashboard')}
            onClosePermit={(p) => setClosingPermit(p)}
          />
        )}

        {view === 'create' && (
          <CreatePermitForm
            initialType={createPresetType}
            existingCount={permits.length}
            onCancel={() => setView('dashboard')}
            onCreated={(permit, evidence) => {
              setIssuedConfirmation({ permit, evidence });
            }}
          />
        )}

        {view === 'history' && (
          <HistoryArchive onViewPermit={(p) => handleOpenDetail(p, 'history')} />
        )}

        {view === 'standards' && (
          <PermitStandards onStartPermit={(t) => handleOpenCreate(t)} />
        )}

        {view === 'detail' && selectedPermit && (
          <PermitDetailView
            permit={selectedPermit}
            isAdmin={isAdmin}
            onBack={() => setView(returnView)}
            onOpenCloseModal={(p) => setClosingPermit(p)}
            onDeleted={() => {
              showToast('Permit record deleted.');
              setSelectedPermit(null);
              setView(returnView);
            }}
            onUpdated={(updated) => {
              setSelectedPermit(updated);
              showToast('Permit record updated.');
            }}
          />
        )}
      </main>

      {/* Quiet Footer with Optional EHS Admin Google Sign-In */}
      <footer className="no-print hidden md:block border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-slate-500">
          <span>PlantSafe PTW · General/Cold, Work at Height, Hot Work & Confined Space EHS System</span>
          <div className="flex items-center gap-3">
            {currentUser ? (
              <>
                <span className="font-mono text-slate-700">
                  {currentUser.email} {isAdmin ? '(EHS Admin)' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => signOutUser()}
                  className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => signInWithGoogle().catch(() => undefined)}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                EHS Admin Sign In
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Mobile Compact Bottom Navigation (<= 60px, well under 15% mobile height) */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-3 h-14">
        <button
          type="button"
          onClick={() => setView('dashboard')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
            view === 'dashboard' ? 'text-[#0052cc]' : 'text-slate-500'
          }`}
        >
          <Activity className="w-4 h-4" />
          Live
        </button>
        <button
          type="button"
          onClick={() => setView('history')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
            view === 'history' ? 'text-[#0052cc]' : 'text-slate-500'
          }`}
        >
          <Archive className="w-4 h-4" />
          Archive
        </button>
        <button
          type="button"
          onClick={() => setView('standards')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
            view === 'standards' ? 'text-[#0052cc]' : 'text-slate-500'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Forms
        </button>
      </nav>

      {/* Close Permit Modal */}
      {closingPermit && (
        <ClosePermitModal
          permit={closingPermit}
          onClose={() => setClosingPermit(null)}
          onClosed={() => {
            setClosingPermit(null);
            showToast('Permit closed and handback timestamp recorded.');
          }}
        />
      )}

      {/* Post-Issuance Confirmation Modal with Full PDF Download */}
      {issuedConfirmation && (
        <PermitIssuedModal
          permit={issuedConfirmation.permit}
          evidence={issuedConfirmation.evidence}
          onBackToDashboard={() => {
            setIssuedConfirmation(null);
            showToast('Permit issued and saved to cloud database.');
            setView('dashboard');
          }}
        />
      )}

      {/* Confirmation Toast */}
      {toast && (
        <div className="no-print fixed bottom-16 md:bottom-6 right-4 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-md shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
