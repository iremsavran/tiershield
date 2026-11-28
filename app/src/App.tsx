import React, { useState, useEffect } from 'react';
import './styles/global.css';
import { Header } from './components/layout';
import { ToastBanner } from './components/common';
import { AuthModal } from './components/auth/AuthModal';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { CreateEscrowPage } from './pages/CreateEscrowPage';
import { EscrowDetailPage } from './pages/EscrowDetailPage';
import { useEscrowProgram } from './hooks/useEscrowProgram';
import { Escrow } from './types/escrow';

export const App: React.FC = () => {
  const {
    currentUser,
    setCurrentUser,
    handleLogout: logoutFromHook,
    activeRole,
    escrows,
    stats,
    connectedWallet,
    isProgramLive,
    isSyncingEscrows,
    refreshEscrows,
    walletBalanceSol,
    splBalances,
    isBalanceLoading,
    accountWalletMismatch,
    syncConnectedWalletToAccount,
    notifyAddressCopied,
    notifyWalletDisconnected,
    isProcessing,
    txState,
    resetTxState,
    toasts,
    removeToast,
    createEscrow,
    submitMilestone,
    requestRevision,
    releaseMilestone,
    cancelEscrow,
  } = useEscrowProgram();

  // Active tab: if user is logged in -> dashboard; otherwise -> landing
  const [activeTab, setActiveTab] = useState<'landing' | 'dashboard' | 'create' | 'detail'>(() => {
    return currentUser ? 'dashboard' : 'landing';
  });

  const [selectedEscrow, setSelectedEscrow] = useState<Escrow | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Sync tab on auth/role changes & strictly block Freelancers from Create Escrow route
  useEffect(() => {
    if (!currentUser && activeTab !== 'landing') {
      setActiveTab('landing');
      setSelectedEscrow(null);
      return;
    }
    if (currentUser && currentUser.role !== 'Client' && activeTab === 'create') {
      setActiveTab('dashboard');
    }
  }, [currentUser, activeTab]);

  // Strict ownership check for currently open detail escrow
  const liveSelectedEscrow = selectedEscrow
    ? escrows.find(e => e.escrowId === selectedEscrow.escrowId) || null
    : null;

  useEffect(() => {
    if (activeTab === 'detail' && !liveSelectedEscrow && currentUser) {
      setSelectedEscrow(null);
      setActiveTab('dashboard');
    }
  }, [activeTab, liveSelectedEscrow, currentUser]);

  const handleLogout = () => {
    logoutFromHook();
    setActiveTab('landing');
    setSelectedEscrow(null);
  };

  // Handle selecting an escrow for detail view
  const handleSelectEscrow = (escrow: Escrow) => {
    setSelectedEscrow(escrow);
    setActiveTab('detail');
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-canvas)' }}>
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        walletBalanceSol={walletBalanceSol}
        isBalanceLoading={isBalanceLoading}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        onAddressCopied={notifyAddressCopied}
        onWalletDisconnected={notifyWalletDisconnected}
      />

      {/* Main View Area */}
      <main>
        {/* Landing / Welcome Screen (always viewable via logo, default when signed out) */}
        {activeTab === 'landing' && (
          <LandingPage
            onOpenAuth={() => (currentUser ? setActiveTab('dashboard') : setIsAuthModalOpen(true))}
          />
        )}

        {/* Authenticated Dashboard */}
        {currentUser && activeTab === 'dashboard' && (
          <DashboardPage
            escrows={escrows}
            stats={stats}
            currentUser={currentUser}
            connectedWallet={connectedWallet}
            isSyncingEscrows={isSyncingEscrows}
            onRefreshEscrows={refreshEscrows}
            accountWalletMismatch={accountWalletMismatch}
            onSyncWallet={syncConnectedWalletToAccount}
            onSelectEscrow={handleSelectEscrow}
            onCreateNew={() => setActiveTab('create')}
            onOpenAuth={() => setIsAuthModalOpen(true)}
          />
        )}

        {/* Authenticated Create Escrow (Client only) */}
        {currentUser && activeTab === 'create' && (
          <CreateEscrowPage
            currentUser={currentUser}
            connectedWallet={connectedWallet}
            walletBalanceSol={walletBalanceSol}
            splBalances={splBalances}
            isProgramLive={isProgramLive}
            isBalanceLoading={isBalanceLoading}
            accountWalletMismatch={accountWalletMismatch}
            onSyncWallet={syncConnectedWalletToAccount}
            txState={txState}
            onResetTxState={resetTxState}
            onBack={() => setActiveTab('dashboard')}
            onSubmit={async input => {
              const newEscrow = await createEscrow(input);
              setSelectedEscrow(newEscrow);
              setActiveTab('detail');
              return newEscrow;
            }}
            isProcessing={isProcessing}
          />
        )}

        {/* Authenticated Escrow Detail */}
        {currentUser && activeTab === 'detail' && liveSelectedEscrow && (
          <EscrowDetailPage
            escrow={liveSelectedEscrow}
            activeRole={activeRole}
            connectedWallet={connectedWallet}
            isProgramLive={isProgramLive}
            txState={txState}
            onResetTxState={resetTxState}
            onBack={() => setActiveTab('dashboard')}
            onSubmitMilestone={submitMilestone}
            onRequestRevision={requestRevision}
            onReleaseMilestone={releaseMilestone}
            onCancelEscrow={cancelEscrow}
            isProcessing={isProcessing}
          />
        )}
      </main>

      {/* Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={user => {
          setCurrentUser(user);
          setIsAuthModalOpen(false);
          setActiveTab('dashboard');
        }}
      />

      {/* Notification Toasts */}
      <ToastBanner toasts={toasts} onDismiss={removeToast} />
    </div>
  );
};

export default App;
