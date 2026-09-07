"use client";
import { useEffect, useState } from 'react';

export function PasswordLink({ endpoint }: { endpoint: string }) {
  const [message, setMessage] = useState('');
  useEffect(() => {
    const url = new URL(window.location.href);
    const password = url.searchParams.get('Password');
    if (password === null) return;
    url.searchParams.delete('Password');
    // Remove credentials before any auth request, including the error case.
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    fetch(endpoint, { method: 'POST', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase: password }) }).then(async response => {
      if (!response.ok) { const data = await response.json(); throw new Error(data.error || '自动验证失败，请手动输入口令。'); }
      window.location.reload();
    }).catch(error => setMessage(error instanceof Error ? error.message : '自动验证失败，请手动输入口令。'));
  }, [endpoint]);
  return message ? <p className="password-link-notice" role="alert">{message}</p> : null;
}
