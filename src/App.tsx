import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { AegisProvider } from './contexts/AegisContext';
import { ToastStack } from './components/common/MotionPrimitives';
import { AppShell } from './components/navigation/AppShell';
import { AegisWebGLErrorBoundary } from './components/visualizations/AegisWebGLErrorBoundary';
import type { ActiveSceneMode } from './components/visualizations/GlobalAegisCanvas';

const GlobalAegisCanvas = lazy(() =>
  import('./components/visualizations/GlobalAegisCanvas').then((m) => ({
    default: m.GlobalAegisCanvas,
  }))
);

const LandingPage = lazy(() =>
  import('./pages/Landing/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/Dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const GuardPage = lazy(() =>
  import('./pages/Guard/GuardPage').then((m) => ({ default: m.GuardPage }))
);
const AirlockPage = lazy(() =>
  import('./pages/Airlock/AirlockPage').then((m) => ({ default: m.AirlockPage }))
);
const CapsulesPage = lazy(() =>
  import('./pages/Capsules/CapsulesPage').then((m) => ({ default: m.CapsulesPage }))
);
const RelayPage = lazy(() =>
  import('./pages/Relay/RelayPage').then((m) => ({ default: m.RelayPage }))
);
const LedgerPage = lazy(() =>
  import('./pages/Ledger/LedgerPage').then((m) => ({ default: m.LedgerPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/Settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function getSceneModeFromPath(pathname: string): ActiveSceneMode {
  if (pathname.startsWith('/dashboard')) return 'dashboard';
  if (pathname.startsWith('/guard')) return 'guard';
  if (pathname.startsWith('/airlock')) return 'airlock';
  if (pathname.startsWith('/capsules')) return 'capsules';
  if (pathname.startsWith('/relay')) return 'relay';
  if (pathname.startsWith('/ledger')) return 'ledger';
  if (pathname.startsWith('/settings')) return 'settings';
  return 'landing';
}

const PageLoader: React.FC = () => (
  <div className="min-h-[45vh] flex items-center justify-center">
    <div className="aegis-panel px-5 py-3 text-xs font-mono" style={{ color: 'var(--accent-primary)' }}>
      Initializing AEGISLIGHT Module...
    </div>
  </div>
);

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  const { reducedMotion } = useTheme();
  const sceneMode = getSceneModeFromPath(location.pathname);
  const isLanding = sceneMode === 'landing';

  const wrapTransition = (node: React.ReactNode) => (
    <motion.div
      key={location.pathname}
      initial={reducedMotion ? undefined : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
      transition={{ duration: reducedMotion ? 0 : 0.24, ease: 'easeOut' }}
    >
      <Suspense fallback={<PageLoader />}>{node}</Suspense>
    </motion.div>
  );

  return (
    <>
      <AegisWebGLErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <GlobalAegisCanvas sceneMode={sceneMode} />
        </Suspense>
      </AegisWebGLErrorBoundary>

      <AnimatePresence mode="wait">
        {isLanding ? (
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={wrapTransition(<LandingPage />)} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        ) : (
          <AppShell>
            <Routes location={location} key={location.pathname}>
              <Route path="/dashboard" element={wrapTransition(<DashboardPage />)} />
              <Route path="/guard" element={wrapTransition(<GuardPage />)} />
              <Route path="/airlock" element={wrapTransition(<AirlockPage />)} />
              <Route path="/capsules" element={wrapTransition(<CapsulesPage />)} />
              <Route path="/relay" element={wrapTransition(<RelayPage />)} />
              <Route path="/ledger" element={wrapTransition(<LedgerPage />)} />
              <Route path="/settings" element={wrapTransition(<SettingsPage />)} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </AppShell>
        )}
      </AnimatePresence>

      <ToastStack />
    </>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AegisProvider>
        <BrowserRouter>
          <AnimatedRoutes />
        </BrowserRouter>
      </AegisProvider>
    </ThemeProvider>
  );
};

export default App;
