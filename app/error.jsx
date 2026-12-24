'use client';
import { useEffect } from 'react';
import { Lost } from '@/components/site/Lost';

export default function Broken({ error, unstable_retry, reset }) {
  useEffect(() => {
    // A fault on the server is already on the owner's page; this one happened in the browser.
    if (!error?.digest) fetch('/api/broke', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ page: location.pathname, text: String(error?.message ?? '').slice(0, 300) }) }).catch(() => {});
  }, [error]);
  return <Lost title="This page stopped working." text="We have been told about it. Tasks that are running carry on, and your balance is not affected." retry={() => (unstable_retry ?? reset)()} />;
}
