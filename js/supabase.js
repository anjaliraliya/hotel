import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

// Vite relies on variables securely prefixed with "VITE_" loaded from .env.local
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  document.body.innerHTML = `
    <div style="background-color: var(--black-card); padding: 60px; text-align: center; height: 100vh; display: flex; flex-direction: column; justify-content: center;">
      <h1 style="color: #ff4d4d; margin-bottom: 16px;">🔑 Missing Supabase Keys</h1>
      <p style="color: var(--white-muted); font-size: 1.125rem;">
        Your application is trying to start, but the JavaScript crashed because you haven't correctly filled out your <b>.env.local</b> file yet.
      </p>
      <p style="color: var(--white); margin-top: 24px;">Please create or update <b>.env.local</b> with these exact variable names:</p>
      <pre style="background: rgba(0,0,0,0.5); padding: 20px; border-radius: 8px; font-family: monospace; color: var(--gold); margin: 16px auto; display: inline-block; text-align: left;">
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here...
      </pre>
    </div>
  `;
  throw new Error("Supabase credentials missing from .env.local - stopping execution.");
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Auth state listener (run on every page)
supabase.auth.onAuthStateChange((event, session) => {
  const isAuthPage = window.location.pathname.endsWith('/auth.html') || window.location.pathname === '/auth.html';
  
  if (!session && !isAuthPage) {
    window.location.href = './auth.html';
  } else if (session && isAuthPage) {
    window.location.href = './index.html';
  }
});

// Helper function to get current user
export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}
