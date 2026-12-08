function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { url, key };
}

export async function sendSupabaseConfirmationEmail(
  email: string,
  password: string,
  redirectOrigin?: string
): Promise<{ sent: boolean; error?: string }> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return { sent: false, error: 'SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY não configurados.' };
  }

  const redirectTo = redirectOrigin ? `${redirectOrigin}/login?email_confirmed=1` : undefined;
  const endpoint = redirectTo
    ? `${cfg.url}/auth/v1/signup?redirect_to=${encodeURIComponent(redirectTo)}`
    : `${cfg.url}/auth/v1/signup`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as any;
    const msg = data?.msg || data?.error_description || data?.message || '';
    // If user already exists in Supabase Auth, try resending signup email
    if (msg.toLowerCase().includes('already registered')) {
      return resendSupabaseConfirmationEmail(email, redirectOrigin);
    }
    return { sent: false, error: msg || 'Não foi possível enviar o e-mail de confirmação.' };
  }

  return { sent: true };
}

export async function resendSupabaseConfirmationEmail(
  email: string,
  redirectOrigin?: string
): Promise<{ sent: boolean; error?: string }> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return { sent: false, error: 'SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY não configurados.' };
  }

  const redirectTo = redirectOrigin ? `${redirectOrigin}/login?email_confirmed=1` : undefined;
  const endpoint = redirectTo
    ? `${cfg.url}/auth/v1/resend?redirect_to=${encodeURIComponent(redirectTo)}`
    : `${cfg.url}/auth/v1/resend`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ type: 'signup', email }),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as any;
    return {
      sent: false,
      error: data?.msg || data?.error_description || data?.message || 'Erro ao reenviar e-mail.',
    };
  }

  return { sent: true };
}

export async function checkSupabaseEmailConfirmed(
  email: string,
  password: string
): Promise<boolean> {
  const cfg = getSupabaseConfig();
  if (!cfg) return false;

  const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  return res.ok;
}

export async function verifySupabaseAccessToken(accessToken: string): Promise<string | null> {
  const cfg = getSupabaseConfig();
  if (!cfg || !accessToken) return null;

  const res = await fetch(`${cfg.url}/auth/v1/user`, {
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as { email?: string } | null;
  return data?.email ? data.email.toLowerCase().trim() : null;
}

export async function sendSupabasePasswordResetEmail(
  email: string,
  redirectOrigin?: string
): Promise<{ sent: boolean; error?: string }> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return { sent: false, error: 'SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY não configurados.' };
  }

  const redirectTo = redirectOrigin ? `${redirectOrigin}/login?reset_password=1` : undefined;
  const endpoint = redirectTo
    ? `${cfg.url}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`
    : `${cfg.url}/auth/v1/recover`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as any;
    return {
      sent: false,
      error: data?.msg || data?.error_description || data?.message || 'Não foi possível enviar o e-mail de recuperação.',
    };
  }

  return { sent: true };
}

export async function ensureSupabaseUserForRecovery(
  email: string,
  fallbackPassword: string
): Promise<void> {
  const cfg = getSupabaseConfig();
  if (!cfg) return;
  // Create user in Supabase Auth (confirmed) if they were seeded/created before Supabase Auth sync
  await fetch(`${cfg.url}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      password: fallbackPassword,
      email_confirm: true,
    }),
  }).catch(() => null);
}

