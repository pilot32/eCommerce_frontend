import { useEffect, useEffectEvent, useRef, useState } from 'react';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
let scriptPromise;

function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve(window.google.accounts.id);
    script.onerror = () => {
      script.remove();
      scriptPromise = undefined;
      reject(new Error('Google sign-in is temporarily unavailable.'));
    };
    document.head.append(script);
  });
  return scriptPromise;
}

export default function GoogleSignIn({ onCredential }) {
  const mount = useRef(null);
  const [unavailable, setUnavailable] = useState(false);
  const receiveCredential = useEffectEvent(({ credential }) => onCredential(credential));

  useEffect(() => {
    if (!CLIENT_ID) return;
    let active = true;
    loadGoogleIdentity().then((identity) => {
      if (!active) return;
      identity.initialize({ client_id: CLIENT_ID, callback: (response) => {
        if (active) receiveCredential(response);
      } });
      identity.renderButton(mount.current, { theme: 'outline', size: 'large', text: 'signin_with' });
    }).catch(() => { if (active) setUnavailable(true); });
    return () => { active = false; };
  }, []);

  if (!CLIENT_ID) return null;
  return (
    <div className="mt-5 border-t border-sand pt-5">
      {unavailable ? <p role="status" className="text-sm text-ink-soft">Google sign-in is temporarily unavailable. Use email to continue.</p> : <div ref={mount} />}
    </div>
  );
}
