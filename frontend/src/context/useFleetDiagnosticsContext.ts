import { useContext } from 'react';
import { FleetDiagnosticsContext } from './FleetDiagnosticsContextDefinition';

export function useFleetDiagnosticsContext() {
  const ctx = useContext(FleetDiagnosticsContext);
  if (!ctx) {
    throw new Error(
      'useFleetDiagnosticsContext must be used inside FleetDiagnosticsProvider'
    );
  }
  return ctx;
}
