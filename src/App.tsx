/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Customer, 
  Group, 
  Center, 
  Loan, 
  CollectionTransaction, 
  AccountingEntry, 
  Branch, 
  Employee, 
  RecoveryPTP, 
  AppSettings, 
  UserRole,
  LoanStatus 
} from './types';
import { StorageService } from './services/storage';
import { Header } from './components/Header';
import { Sidebar, NavigationTab } from './components/Sidebar';
import { MobileNav } from './components/MobileNav';
import { ReceiptModal } from './components/ReceiptModal';
import { DashboardView } from './views/DashboardView';
import { CustomerManagementView } from './views/CustomerManagementView';
import { GroupCenterView } from './views/GroupCenterView';
import { LoanManagementView } from './views/LoanManagementView';
import { CollectionModuleView } from './views/CollectionModuleView';
import { LoanCalculatorView } from './views/LoanCalculatorView';
import { DocumentCenterView } from './views/DocumentCenterView';
import { AccountingView } from './views/AccountingView';
import { OverdueRecoveryView } from './views/OverdueRecoveryView';
import { ReportsView } from './views/ReportsView';
import { StaffBranchView } from './views/StaffBranchView';
import { SettingsView } from './views/SettingsView';
import { QRCenterView } from './views/QRCenterView';
import { LoginScreen } from './components/LoginScreen';

export default function App() {
  // Authentication State
  const [currentUser, setCurrentUser] = useState<Employee | null>(() => {
    const session = StorageService.getAuthSession();
    return session?.user || null;
  });

  // App State from Storage
  const [settings, setSettings] = useState<AppSettings>(() => StorageService.getSettings());
  const [customers, setCustomers] = useState<Customer[]>(() => StorageService.getCustomers());
  const [groups, setGroups] = useState<Group[]>(() => StorageService.getGroups());
  const [centers, setCenters] = useState<Center[]>(() => StorageService.getCenters());
  const [loans, setLoans] = useState<Loan[]>(() => StorageService.getLoans());
  const [collections, setCollections] = useState<CollectionTransaction[]>(() => StorageService.getCollections());
  const [accounting, setAccounting] = useState<AccountingEntry[]>(() => StorageService.getAccountingEntries());
  const [branches, setBranches] = useState<Branch[]>(() => StorageService.getBranches());
  const [employees, setEmployees] = useState<Employee[]>(() => StorageService.getEmployees());
  const [recovery, setRecovery] = useState<RecoveryPTP[]>(() => StorageService.getRecoveryList());
  const [offlineQueue, setOfflineQueue] = useState<CollectionTransaction[]>(() => StorageService.getOfflineQueue());

  // Navigation and UI state
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeRole, setActiveRole] = useState<UserRole>(() => currentUser?.role || 'super_admin');
  const [isOffline, setIsOffline] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<CollectionTransaction | null>(null);
  const [selectedLoanForDocs, setSelectedLoanForDocs] = useState<string | undefined>(undefined);
  const [prefillCustomerIdForLoan, setPrefillCustomerIdForLoan] = useState<string | undefined>(undefined);

  // Authentication Handlers
  const handleLoginSuccess = (user: Employee) => {
    setCurrentUser(user);
    setActiveRole(user.role);
  };

  const handleAttemptLogin = (identifier: string, pass: string): Employee | null => {
    const user = StorageService.login(identifier, pass);
    if (user) {
      setEmployees(StorageService.getEmployees());
      setBranches(StorageService.getBranches());
    }
    return user;
  };

  const handleLogout = () => {
    StorageService.logout();
    setCurrentUser(null);
  };

  // Sync dark mode class and theme attribute on document
  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dataset.theme = settings.theme || 'navy';
  }, [settings.darkMode, settings.theme]);

  // Update Settings
  const handleUpdateSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    StorageService.saveSettings(newSettings);
  };

  // Customers CRUD
  const handleSaveCustomer = (customer: Customer) => {
    StorageService.saveCustomer(customer);
    setCustomers(StorageService.getCustomers());
  };

  const handleDeleteCustomer = (id: string) => {
    StorageService.deleteCustomer(id);
    setCustomers(StorageService.getCustomers());
  };

  // Loans CRUD & Workflow
  const handleSaveLoan = (loan: Loan) => {
    StorageService.saveLoan(loan);
    setLoans(StorageService.getLoans());
  };

  const handleUpdateLoanStatus = (loanId: string, status: LoanStatus) => {
    StorageService.updateLoanStatus(loanId, status);
    setLoans(StorageService.getLoans());
  };

  const handleDisburseLoan = (loanId: string, mode: 'cash' | 'bank_transfer' | 'imps', refNo: string) => {
    StorageService.disburseLoan(loanId, mode, refNo);
    setLoans(StorageService.getLoans());
    setBranches(StorageService.getBranches());
    setAccounting(StorageService.getAccountingEntries());
  };

  // Collections & Offline Sync
  const handleRecordCollection = (entry: any): CollectionTransaction => {
    const tx = StorageService.recordCollection(entry, isOffline);
    setCollections(StorageService.getCollections());
    setLoans(StorageService.getLoans());
    setBranches(StorageService.getBranches());
    setAccounting(StorageService.getAccountingEntries());
    setOfflineQueue(StorageService.getOfflineQueue());
    return tx;
  };

  const handleRecordBulkCollection = (entries: any[]) => {
    entries.forEach(entry => {
      StorageService.recordCollection(entry, false);
    });
    setCollections(StorageService.getCollections());
    setLoans(StorageService.getLoans());
    setBranches(StorageService.getBranches());
    setAccounting(StorageService.getAccountingEntries());
  };

  const handleDeleteCollection = (id: string): boolean => {
    const ok = StorageService.deleteCollection(id);
    if (ok) {
      setCollections(StorageService.getCollections());
      setLoans(StorageService.getLoans());
      setBranches(StorageService.getBranches());
      setAccounting(StorageService.getAccountingEntries());
    }
    return ok;
  };

  const handleVerifySupervisorPassword = (password: string): boolean => {
    return StorageService.verifySupervisorPassword(password);
  };

  const handleSyncOffline = () => {
    StorageService.syncOfflineQueue();
    setCollections(StorageService.getCollections());
    setLoans(StorageService.getLoans());
    setBranches(StorageService.getBranches());
    setAccounting(StorageService.getAccountingEntries());
    setOfflineQueue([]);
  };

  // Accounting
  const handleRecordAccountingEntry = (entry: AccountingEntry) => {
    StorageService.recordAccountingEntry(entry);
    setAccounting(StorageService.getAccountingEntries());
  };

  // Centers & Groups
  const handleSaveCenter = (center: Center) => {
    StorageService.saveCenter(center);
    setCenters(StorageService.getCenters());
  };

  const handleSaveGroup = (group: Group) => {
    StorageService.saveGroup(group);
    setGroups(StorageService.getGroups());
  };

  // Recovery & PTP
  const handleSavePTP = (ptp: RecoveryPTP) => {
    StorageService.saveRecoveryPTP(ptp);
    setRecovery(StorageService.getRecoveryList());
  };

  // Reset to Demo Data
  const handleResetData = () => {
    StorageService.resetToDemo();
    setSettings(StorageService.getSettings());
    setCustomers(StorageService.getCustomers());
    setGroups(StorageService.getGroups());
    setCenters(StorageService.getCenters());
    setLoans(StorageService.getLoans());
    setCollections(StorageService.getCollections());
    setAccounting(StorageService.getAccountingEntries());
    setBranches(StorageService.getBranches());
    setEmployees(StorageService.getEmployees());
    setRecovery(StorageService.getRecoveryList());
    setOfflineQueue([]);
  };

  // View Navigation Shortcuts
  const navigateToTab = (tab: NavigationTab) => {
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNewLoanForCustomer = (custId: string) => {
    setPrefillCustomerIdForLoan(custId);
    setCurrentTab('loans');
  };

  const handleSelectLoanForDocs = (loan: Loan) => {
    setSelectedLoanForDocs(loan.id);
    setCurrentTab('documents');
  };

  const tabTitles: Record<NavigationTab, string> = {
    dashboard: 'Executive Dashboard',
    customers: 'Customer KYC & Directory',
    groups: 'Kendra & JLG Operations',
    loans: 'Loans',
    collection: 'Field Collection Desk',
    calculator: 'EMI & Amortization Calculator',
    documents: 'Legal Documentation Center',
    accounting: 'Cash Book & General Ledger',
    overdue: 'Overdue & Recovery Desk',
    reports: 'Financial Reports & Analytics',
    staff: 'Staff & Branch Infrastructure',
    qr: 'UPI QR Payment Gateway',
    settings: 'Settings & Master Panel'
  };

  if (!currentUser) {
    return (
      <LoginScreen
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onLoginSuccess={handleLoginSuccess}
        onAttemptLogin={handleAttemptLogin}
      />
    );
  }

  const isMobileView = settings.viewMode === 'mobile';

  return (
    <div className={`bg-slate-950 text-slate-100 flex flex-col font-sans transition-colors ${
      settings.darkMode ? 'dark' : ''
    } ${isMobileView ? 'min-h-screen items-center bg-slate-900/95 sm:py-4' : 'h-screen overflow-hidden'}`}>
      <div className={
        isMobileView
          ? 'mobile-shell w-full max-w-[430px] h-[100dvh] sm:h-[calc(100dvh-2rem)] bg-slate-950 flex flex-col overflow-hidden sm:rounded-[28px] sm:border sm:border-slate-700/80 sm:shadow-2xl sm:shadow-black/60'
          : 'w-full h-screen flex flex-col overflow-x-auto overflow-y-hidden'
      }>
        <div className={isMobileView ? 'flex flex-col flex-1 min-h-0' : 'min-w-[1024px] flex flex-col flex-1 min-h-0 h-full'}>
          {/* Top Bar Header */}
          <Header
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            activeRole={activeRole}
            onChangeRole={setActiveRole}
            isOffline={isOffline}
            onToggleOffline={() => setIsOffline(!isOffline)}
            offlineQueueCount={offlineQueue.length}
            onSyncOffline={handleSyncOffline}
            onOpenQuickCollection={() => navigateToTab('collection')}
            onOpenNewLoan={() => navigateToTab('loans')}
            currentViewTitle={tabTitles[currentTab]}
            currentUser={currentUser}
            onLogout={handleLogout}
          />

          {/* Main Workspace: Sidebar (Desktop) + Viewport */}
          <div className="flex-1 flex overflow-hidden min-h-0">
            {/* Navigation Sidebar (Desktop Mode Only) */}
            {!isMobileView && (
              <Sidebar
                currentTab={currentTab}
                onSelectTab={navigateToTab}
                language={settings.language || 'en'}
                activeRole={activeRole}
                collapsed={sidebarCollapsed}
                onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
                currentUser={currentUser}
                onLogout={handleLogout}
              />
            )}

            {/* Content Viewport */}
            <main className={`flex-1 overflow-y-auto bg-slate-950/70 ${isMobileView ? 'mobile-main p-3' : 'p-4 sm:p-6 lg:p-8'}`}>
              <div className="max-w-7xl mx-auto">
            {currentTab === 'dashboard' && (
              <DashboardView
                customers={customers}
                loans={loans}
                collections={collections}
                branches={branches}
                centers={centers}
                settings={settings}
                onNavigate={navigateToTab}
                onOpenQuickCollection={() => navigateToTab('collection')}
                onOpenNewCustomer={() => navigateToTab('customers')}
                onOpenNewLoan={() => navigateToTab('loans')}
                onViewReceipt={(receipt) => setActiveReceipt(receipt)}
              />
            )}

            {currentTab === 'customers' && (
              <CustomerManagementView
                customers={customers}
                loans={loans}
                centers={centers}
                groups={groups}
                settings={settings}
                onSaveCustomer={handleSaveCustomer}
                onDeleteCustomer={handleDeleteCustomer}
                onOpenNewLoanForCustomer={handleOpenNewLoanForCustomer}
              />
            )}

            {currentTab === 'groups' && (
              <GroupCenterView
                centers={centers}
                groups={groups}
                customers={customers}
                loans={loans}
                settings={settings}
                onSaveCenter={handleSaveCenter}
                onSaveGroup={handleSaveGroup}
                onRecordBulkCollection={handleRecordBulkCollection}
              />
            )}

            {currentTab === 'loans' && (
              <LoanManagementView
                loans={loans}
                customers={customers}
                settings={settings}
                onSaveLoan={handleSaveLoan}
                onUpdateLoanStatus={handleUpdateLoanStatus}
                onDisburseLoan={handleDisburseLoan}
                onSelectLoanForDocs={handleSelectLoanForDocs}
                initialCustomerId={prefillCustomerIdForLoan}
              />
            )}

            {currentTab === 'collection' && (
              <CollectionModuleView
                loans={loans}
                customers={customers}
                centers={centers}
                groups={groups}
                collections={collections}
                settings={settings}
                activeRole={activeRole}
                isOffline={isOffline}
                onToggleOffline={() => setIsOffline(!isOffline)}
                offlineQueueCount={offlineQueue.length}
                onSyncOffline={handleSyncOffline}
                onRecordCollection={handleRecordCollection}
                onDeleteCollection={handleDeleteCollection}
                onVerifySupervisorPassword={handleVerifySupervisorPassword}
                onViewReceipt={(receipt) => setActiveReceipt(receipt)}
              />
            )}

            {currentTab === 'calculator' && (
              <LoanCalculatorView
                settings={settings}
              />
            )}

            {currentTab === 'documents' && (
              <DocumentCenterView
                loans={loans}
                customers={customers}
                settings={settings}
                selectedLoanId={selectedLoanForDocs}
              />
            )}

            {currentTab === 'accounting' && (
              <AccountingView
                entries={accounting}
                branches={branches}
                settings={settings}
                onRecordEntry={handleRecordAccountingEntry}
              />
            )}

            {currentTab === 'overdue' && (
              <OverdueRecoveryView
                recoveryList={recovery}
                loans={loans}
                customers={customers}
                settings={settings}
                onSavePTP={handleSavePTP}
                onSelectCustomerForCollection={(custId) => {
                  setPrefillCustomerIdForLoan(custId);
                  navigateToTab('collection');
                }}
              />
            )}

            {currentTab === 'reports' && (
              <ReportsView
                loans={loans}
                customers={customers}
                collections={collections}
                branches={branches}
                accountingEntries={accounting}
                settings={settings}
              />
            )}

            {currentTab === 'staff' && (
              <StaffBranchView
                branches={branches}
                employees={employees}
                settings={settings}
                onSaveEmployee={(emp) => {
                  const updated = [...employees, emp];
                  setEmployees(updated);
                  localStorage.setItem('siddhi_employees', JSON.stringify(updated));
                }}
                onSaveBranch={(br) => {
                  const updated = [...branches, br];
                  setBranches(updated);
                  localStorage.setItem('siddhi_branches', JSON.stringify(updated));
                }}
              />
            )}

            {currentTab === 'qr' && (
              <QRCenterView
                loans={loans}
                customers={customers}
                settings={settings}
              />
            )}

            {currentTab === 'settings' && (
              <SettingsView
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                activeRole={activeRole}
                onChangeRole={setActiveRole}
                onResetData={handleResetData}
              />
            )}
              </div>
            </main>
          </div>

          {/* Mobile Bottom Navigation Bar & Menu Drawer (Mobile Mode Only) */}
          {isMobileView && (
            <MobileNav
              currentTab={currentTab}
              onSelectTab={navigateToTab}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              activeRole={activeRole}
              isOffline={isOffline}
              onToggleOffline={() => setIsOffline(!isOffline)}
              currentUser={currentUser}
              onLogout={handleLogout}
            />
          )}
        </div>
      </div>

      {/* Payment Receipt Modal (Thermal & A4 Slip) */}
      {activeReceipt && (
        <ReceiptModal
          receipt={activeReceipt}
          settings={settings}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}
