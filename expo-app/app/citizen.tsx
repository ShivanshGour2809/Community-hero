import React from 'react';
import { AppShell } from '../src/components/AppShell';
import { CitizenView } from '../src/views/CitizenView';

export default function CitizenScreen() {
  return (
    <AppShell>
      <CitizenView />
    </AppShell>
  );
}
