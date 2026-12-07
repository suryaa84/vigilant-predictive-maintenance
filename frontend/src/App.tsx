import { useState, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeProvider';
import { NotificationProvider } from './context/NotificationProvider';
import { DEMO_MACHINES } from './data/mockData';
import type { Machine } from './types';
import { AppLayout } from './components/layout/AppLayout';

const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const LiveMonitoringPage = lazy(() =>
  import('./pages/LiveMonitoringPage').then((m) => ({ default: m.LiveMonitoringPage }))
);
const PlaceholderPage = lazy(() =>
  import('./pages/PlaceholderPage').then((m) => ({ default: m.PlaceholderPage }))
);

export function App() {
  const [selectedMachine, setSelectedMachine] = useState<Machine>(DEMO_MACHINES[0]);

  return (
    <ThemeProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>
            <Route
              element={
                <AppLayout
                  selectedMachine={selectedMachine}
                  onSelectMachine={setSelectedMachine}
                />
              }
            >
              {/* Overview Dashboard */}
              <Route
                path="/"
                element={
                  <OverviewPage
                    machine={selectedMachine}
                    onSelectMachine={setSelectedMachine}
                  />
                }
              />
              <Route path="/overview" element={<Navigate to="/" replace />} />

              {/* Live Telemetry Monitoring */}
              <Route
                path="/live-monitoring"
                element={
                  <LiveMonitoringPage
                    key={selectedMachine.id}
                    machine={selectedMachine}
                    onSelectMachine={setSelectedMachine}
                  />
                }
              />

              {/* Planned Milestone Pages */}
              <Route path="/machine-health" element={<PlaceholderPage />} />
              <Route path="/fault-detection" element={<PlaceholderPage />} />
              <Route path="/rul-prediction" element={<PlaceholderPage />} />
              <Route path="/maintenance-history" element={<PlaceholderPage />} />
              <Route path="/settings" element={<PlaceholderPage />} />

              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </ThemeProvider>
  );
}

export default App;
