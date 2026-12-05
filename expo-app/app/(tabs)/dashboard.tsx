import React from 'react';
import { AppShell } from '../../src/components/AppShell';
import { useAuth } from '../../src/context/AuthContext';
import { AuthorityView } from '../../src/views/AuthorityView';
import { CitizenView } from '../../src/views/CitizenView';
import { WorkerView } from '../../src/views/WorkerView';

export default function RoleDashboardScreen() {
  const { user } = useAuth();

  return (
    <AppShell>
      {user?.role === 'authority' ? (
        <AuthorityView />
      ) : user?.role === 'worker' ? (
        <WorkerView />
      ) : (
        <CitizenView />
      )}
    </AppShell>
  );
}
