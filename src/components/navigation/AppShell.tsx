import React, { useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  ChevronLeft,
  ChevronRight,
  Database,
  FileKey2,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Moon,
  Palette,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Sliders,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAegis } from '../../contexts/AegisContext';
import { InferenceSourceBadge } from '../common/MotionPrimitives';
import { ThemeStudioDrawer } from '../common/ThemeStudioDrawer';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/guard', label: 'Guard', icon: ShieldAlert },
  { to: '/airlock', label: 'Airlock', icon: FileKey2 },
  { to: '/capsules', label: 'Decision Capsules', icon: Database },
  { to: '/relay', label: 'Relay', icon: Send },
  { to: '/ledger', label: 'Privacy Ledger', icon: Activity },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { mode, setMode } = useTheme();
  const {
    authState,
    connectAnonymous,
    disconnectAuth,
    currentInferenceSource,
    capsules,
    handovers,
  } = useAegis();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return capsules
      .filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.documentType.toLowerCase().includes(q) ||
          c.plainLanguageExplanation.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [capsules, searchQuery]);

  const pendingNotifications = useMemo(
    () =>
      handovers.filter(
        (h) =>
          h.status === 'shared' ||
          h.status === 'viewed' ||
          h.status === 'clarification_requested'
      ),
    [handovers]
  );

  return (
    <div className="min-h-screen relative z-10 flex flex-col lg:flex-row aegis-atmosphere">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          backdropFilter: 'blur(16px)',
        }}
      >
        <div
          className="h-16 px-4 flex items-center justify-between border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
            <img
              src="/aegis-logo.png"
              alt="AEGISLIGHT logo"
              className="w-9 h-9 object-contain shrink-0 select-none"
              style={{ backgroundColor: 'transparent', borderRadius: 0 }}
              draggable={false}
            />
            {!collapsed && (
              <span className="font-display font-bold tracking-tight text-base whitespace-nowrap">
                Aegis<span className="font-editorial italic font-normal text-lg" style={{ color: 'var(--accent-primary)' }}>Light</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-md hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav aria-label="Primary Workspace Navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all"
                style={{
                  backgroundColor: active ? 'rgba(54, 217, 255, 0.14)' : 'transparent',
                  color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  border: active
                    ? '1px solid var(--border-strong)'
                    : '1px solid transparent',
                }}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Bottom Controls */}
        <div
          className="p-3 border-t space-y-1.5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <button
            type="button"
            onClick={() => setThemeDrawerOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium hover:opacity-90 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Palette className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            {!collapsed && <span>Appearance Studio</span>}
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium hover:opacity-90 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Help &amp; Privacy Spec</span>}
          </button>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <User className="w-4 h-4 shrink-0" style={{ color: 'var(--status-success)' }} />
            {!collapsed && (
              <div className="text-left truncate">
                <div className="text-[11px] font-semibold truncate">
                  {authState.isFirebaseAuthenticated ? 'Firebase Connected' : 'Local Session'}
                </div>
                <div className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                  {authState.displayLabel}
                </div>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div
            className="relative z-10 w-72 max-w-[85vw] h-full p-4 flex flex-col aegis-panel-elevated"
          >
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5">
                <img
                  src="/aegis-logo.png"
                  alt="AEGISLIGHT logo"
                  className="w-8 h-8 object-contain shrink-0 select-none"
                  style={{ backgroundColor: 'transparent', borderRadius: 0 }}
                  draggable={false}
                />
                <span className="font-display font-bold">AEGISLIGHT</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                        isActive ? 'font-semibold' : ''
                      }`
                    }
                    style={({ isActive }) => ({
                      backgroundColor: isActive ? 'rgba(54, 217, 255, 0.14)' : 'transparent',
                      color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    })}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setThemeDrawerOpen(true);
              }}
              className="w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-2"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-strong)',
              }}
            >
              <Palette className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              Open Custom Theme Studio
            </button>
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Header */}
        <header
          className="h-16 px-4 md:px-6 border-b sticky top-0 z-30 flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            backdropFilter: 'blur(14px)',
          }}
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Search */}
            <div className="relative max-w-sm w-full hidden sm:block">
              <Search
                className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Decision Capsules..."
                aria-label="Search Decision Capsules"
                className="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-10 aegis-panel-elevated p-2 space-y-1 z-40">
                  {searchResults.map((cap) => (
                    <button
                      key={cap.id}
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        navigate('/capsules');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded text-xs hover:opacity-80 flex items-center justify-between cursor-pointer"
                    >
                      <span className="truncate font-medium">{cap.title}</span>
                      <span className="font-mono text-[10px]" style={{ color: 'var(--accent-primary)' }}>
                        DNA {cap.riskScore}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Controls: Privacy Status, Inference Pill, Theme Switch, Notifications, Profile */}
          <div className="flex items-center gap-2 md:gap-3">
            <div
              className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-ui font-medium"
              style={{
                backgroundColor: 'rgba(90, 224, 175, 0.11)',
                color: 'var(--status-success)',
                border: '1px solid rgba(90, 224, 175, 0.3)',
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Local-First Privacy Active
            </div>

            <InferenceSourceBadge source={currentInferenceSource} compact />

            {/* Theme Quick Selector */}
            <div
              className="hidden md:flex items-center rounded-lg p-0.5"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
              }}
              role="group"
              aria-label="Theme Selector"
            >
              <button
                type="button"
                onClick={() => setMode('dark_command')}
                aria-label="Dark Command theme"
                title="Dark Command"
                className="p-1.5 rounded cursor-pointer"
                style={{
                  backgroundColor:
                    mode === 'dark_command' ? 'var(--accent-primary)' : 'transparent',
                  color: mode === 'dark_command' ? '#060A12' : 'var(--text-muted)',
                }}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMode('light_intelligence')}
                aria-label="Light Intelligence theme"
                title="Light Intelligence"
                className="p-1.5 rounded cursor-pointer"
                style={{
                  backgroundColor:
                    mode === 'light_intelligence' ? 'var(--accent-primary)' : 'transparent',
                  color: mode === 'light_intelligence' ? '#FFFFFF' : 'var(--text-muted)',
                }}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setThemeDrawerOpen(true)}
                aria-label="Open Custom Studio"
                title="Custom Studio"
                className="p-1.5 rounded cursor-pointer"
                style={{
                  backgroundColor:
                    mode === 'custom_studio' ? 'var(--accent-primary)' : 'transparent',
                  color: mode === 'custom_studio' ? '#060A12' : 'var(--text-muted)',
                }}
              >
                <Sliders className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="p-2 rounded-lg border relative cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <Bell className="w-4 h-4" />
                {pendingNotifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-cyan-400 text-[#050911] text-[10px] font-bold flex items-center justify-center">
                    {pendingNotifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 aegis-panel-elevated p-3 space-y-2 z-50">
                  <div className="text-xs font-semibold">Relay &amp; Protection Alerts</div>
                  {pendingNotifications.length === 0 ? (
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      No pending handover notifications.
                    </div>
                  ) : (
                    pendingNotifications.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate('/relay');
                        }}
                        className="w-full text-left p-2 rounded-lg text-xs hover:opacity-90 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="font-semibold truncate">{h.sharedPayload.capsuleTitle}</div>
                        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {h.status.toUpperCase()} · {h.recipientLabel}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotifOpen(false);
                }}
                aria-label="Profile menu"
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <User className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                <span className="hidden md:inline">
                  {authState.isFirebaseAuthenticated ? 'Connected' : 'Local'}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 aegis-panel-elevated p-3 space-y-2.5 z-50">
                  <div>
                    <div className="text-xs font-semibold">{authState.displayLabel}</div>
                    <div className="text-[11px] font-mono truncate" style={{ color: 'var(--text-muted)' }}>
                      UID: {authState.uid}
                    </div>
                  </div>
                  {authState.isFirebaseAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => {
                        disconnectAuth();
                        setProfileOpen(false);
                      }}
                      className="w-full py-1.5 px-3 rounded text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'rgba(255, 92, 112, 0.16)',
                        color: 'var(--status-danger)',
                      }}
                    >
                      Disconnect Session
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        connectAnonymous();
                        setProfileOpen(false);
                      }}
                      className="w-full py-1.5 px-3 rounded text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent-primary)',
                        color: '#060A12',
                      }}
                    >
                      Connect Anonymous Firebase Auth
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full py-1.5 px-3 rounded text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    Firebase &amp; Privacy Settings
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Region */}
        <main id="main-content" className="flex-1 p-4 md:p-6 lg:p-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t flex items-center justify-around py-1.5 px-2"
        style={{
          backgroundColor: 'var(--bg-surface-solid)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className="flex flex-col items-center gap-0.5 py-1 px-2 text-[10px]"
              style={{ color: active ? 'var(--accent-primary)' : 'var(--text-muted)' }}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label.split(' ')[0]}</span>
            </NavLink>
          );
        })}
      </nav>

      <ThemeStudioDrawer open={themeDrawerOpen} onClose={() => setThemeDrawerOpen(false)} />

      {/* Help & Privacy Architecture Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="aegis-panel-elevated max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">AEGISLIGHT Privacy Architecture</h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close help modal"
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              <p>
                <strong>1. Strictly Local Inspection (ONLY_ON_DEVICE):</strong> Raw text, PDFs extracted via PDF.js, and PII token maps stay inside your browser memory and IndexedDB.
              </p>
              <p>
                <strong>2. Explicit Consent Gate (ONLY_IN_CLOUD):</strong> Cloud Gemini analysis is strictly gated behind your preview and approval of the redacted payload, and respects the Remote Config kill switch.
              </p>
              <p>
                <strong>3. Transparent Inference Attribution:</strong> Every badge reads the true SDK <code>inferenceSource</code> (<code>ON_DEVICE</code>, <code>IN_CLOUD</code>, <code>UNAVAILABLE</code>, or <code>PROCESSING_ERROR</code>) without fabrication.
              </p>
              <p>
                <strong>4. Selective Human Continuity (Relay):</strong> Share structured Decision Capsules with trusted advocates without revealing raw private messages or account identifiers.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
