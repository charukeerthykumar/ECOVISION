import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ImagePlus,
  Camera,
  Recycle,
  History,
  BarChart3,
  Info,
  Menu,
  X,
  RefreshCw,
} from 'lucide-react';
import { EcoVisionLogo } from './components/Logo';
import { fetchHealth } from './api/client';
import { DashboardPage } from './pages/DashboardPage';
import { ImageDetectionPage } from './pages/ImageDetectionPage';
import { WebcamPage } from './pages/WebcamPage';
import { SegregationPage } from './pages/SegregationPage';
import { HistoryPage } from './pages/HistoryPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AboutPage } from './pages/AboutPage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Home Dashboard', icon: LayoutDashboard },
  { id: 'detect', label: 'AI Image Detection', icon: ImagePlus },
  { id: 'webcam', label: 'Live Webcam AI', icon: Camera },
  { id: 'segregation', label: 'Segregation Assistant', icon: Recycle },
  { id: 'history', label: 'Detection History', icon: History },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'about', label: 'About EcoVision', icon: Info },
];

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const checkHealth = useCallback(() => {
    setCheckingHealth(true);
    fetchHealth()
      .then((res) => setHealth(res))
      .catch(() => setHealth({ status: 'offline', model_ready: false, database_ready: false }))
      .finally(() => setCheckingHealth(false));
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  useEffect(() => {
    if (!sidebarOpen) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') setSidebarOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  function navigateTo(pageId) {
    setActivePage(pageId);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];
  const engineLabel = health?.model_ready
    ? 'Ready'
    : health?.status === 'offline'
      ? 'Offline'
      : health?.status === 'degraded'
        ? 'Degraded'
        : 'Checking';

  return (
    <div className="ev-shell">
      {sidebarOpen && (
        <div
          className="ev-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`ev-sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <EcoVisionLogo size={38} />
            <button
              type="button"
              className="ev-mobile-menu-btn"
              style={{ background: 'transparent', borderColor: 'rgba(255,255,255,0.2)', color: '#fff' }}
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>

          <div className="ev-nav-section-label">Workspace Modules</div>
          <nav className="ev-nav-list">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`ev-nav-btn ${isActive ? 'active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => navigateTo(item.id)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="ev-sidebar-status">
          <div className="ev-status-row">
            <span style={{ color: '#a7f3d0', fontWeight: 600 }}>YOLOv8 Engine</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span
                className={`ev-dot ${health?.model_ready ? 'ok' : health?.status === 'offline' ? 'err' : 'warn'}`}
              />
              {engineLabel}
            </span>
          </div>
          <div className="ev-status-row">
            <span style={{ color: '#a7f3d0' }}>Compute Device</span>
            <span style={{ fontWeight: 600 }}>
              {health?.model_info?.device ? health.model_info.device.toUpperCase() : '—'}
            </span>
          </div>
          <div className="ev-status-row">
            <span style={{ color: '#a7f3d0' }}>SQLite Store</span>
            <span style={{ fontWeight: 600 }}>
              {health?.database_ready ? 'Connected' : health?.status === 'offline' ? 'Offline' : 'Pending'}
            </span>
          </div>
          {!health?.model_ready && (
            <button
              type="button"
              className="ev-btn ev-btn-outline-light ev-btn-sm"
              style={{ width: '100%', marginTop: 8, padding: '5px 10px', fontSize: '0.74rem' }}
              onClick={checkHealth}
              disabled={checkingHealth}
            >
              <RefreshCw size={12} className={checkingHealth ? 'ev-spin' : ''} />
              {checkingHealth ? 'Checking...' : 'Retry Connection'}
            </button>
          )}
        </div>
      </aside>

      <div className="ev-main">
        <header className="ev-topbar">
          <div className="ev-topbar-left">
            <button
              type="button"
              className="ev-mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              aria-expanded={sidebarOpen}
            >
              <Menu size={20} />
            </button>
            <h1 className="ev-page-title">{currentNav.label}</h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="ev-tagline-pill">See Waste. Sort Smart. Save the Planet.</span>
            {activePage !== 'detect' && (
              <button
                type="button"
                className="ev-btn ev-btn-primary ev-btn-sm"
                onClick={() => navigateTo('detect')}
              >
                <ImagePlus size={15} /> Scan Waste
              </button>
            )}
          </div>
        </header>

        <main className="ev-content">
          {activePage === 'dashboard' && <DashboardPage onNavigate={navigateTo} />}
          {activePage === 'detect' && <ImageDetectionPage />}
          {activePage === 'webcam' && <WebcamPage />}
          {activePage === 'segregation' && <SegregationPage />}
          {activePage === 'history' && <HistoryPage />}
          {activePage === 'analytics' && <AnalyticsPage onNavigate={navigateTo} />}
          {activePage === 'about' && <AboutPage />}
        </main>
      </div>
    </div>
  );
}
