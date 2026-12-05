import React from 'react';
import { AppShell } from '../src/components/AppShell';
import { AuthorityView } from '../src/views/AuthorityView';

export default function AuthorityScreen() {
  return (
    <AppShell>
      <AuthorityView />
    </AppShell>
  );
}
