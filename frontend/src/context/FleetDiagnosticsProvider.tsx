import React from 'react';
import { FleetDiagnosticsContext } from './FleetDiagnosticsContextDefinition';
import { useFleetDiagnostics } from '../hooks/useFleetDiagnostics';

interface FleetDiagnosticsProviderProps {
  focusedMachineId: string;
  children: React.ReactNode;
}

export const FleetDiagnosticsProvider: React.FC<FleetDiagnosticsProviderProps> = ({
  focusedMachineId,
  children,
}) => {
  const value = useFleetDiagnostics(focusedMachineId);

  return (
    <FleetDiagnosticsContext.Provider value={value}>
      {children}
    </FleetDiagnosticsContext.Provider>
  );
};
