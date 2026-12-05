import React from 'react';
import { AppShell } from '../src/components/AppShell';
import { WorkerView } from '../src/views/WorkerView';

export default function WorkerScreen() {
  return (
    <AppShell>
      <WorkerView />
    </AppShell>
  );
}
