import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { guard } from '@/lib/auth';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { addOrgAuditEntry } from '@/lib/db';
import { ChangePasswordSchema, parseBody } from '@/lib/validation';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

// PUT /api/auth/password — change the logged-in user's own password.
// Requires the current password (verified against Supabase) before setting a new one.
export async function PUT(req: NextRequest) {
  const auth = await guard('user');
  if (auth instanceof NextResponse) return auth;

  // Rate limit: 5 change attempts per IP per minute
  const ip = getClientIp(req);
  if (!checkRateLimit(`pwchange:${ip}`, 5, 60_000)) {
    return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  }

  const parsed = await parseBody(req, ChangePasswordSchema);
  if (!parsed.ok) return parsed.response;
  const { currentPassword, newPassword } = parsed.data;

  if (currentPassword === newPassword) {
    return NextResponse.json({ error: 'New password must be different from the current one.' }, { status: 400 });
  }

  // Verify the current password with a throwaway (cookie-less) client so the
  // user's active session is left untouched.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const verifier = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: verifyErr } = await verifier.auth.signInWithPassword({
    email: auth.email,
    password: currentPassword,
  });
  if (verifyErr) {
    return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
  }
  await verifier.auth.signOut().catch(() => {});

  // Update the password with the service-role admin client.
  const admin = createAdminSupabase();
  const { error: updateErr } = await admin.auth.admin.updateUserById(auth.id, {
    password: newPassword,
  });
  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  await addOrgAuditEntry(admin, auth.orgId, auth.id, auth.fullName,
    'Password Changed', 'settings');

  return NextResponse.json({ ok: true });
}
