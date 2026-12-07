import { NextRequest, NextResponse } from 'next/server';
import { guard } from '@/lib/auth';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { ProfileUpdateSchema, parseBody } from '@/lib/validation';

// GET /api/auth/profile — the logged-in user's own editable profile fields.
export async function GET() {
  const auth = await guard('user');
  if (auth instanceof NextResponse) return auth;

  const admin = createAdminSupabase();
  const { data } = await admin
    .from('profiles')
    .select('full_name, job_title')
    .eq('id', auth.id)
    .maybeSingle();

  return NextResponse.json({
    fullName: (data as any)?.full_name ?? auth.fullName,
    jobTitle: (data as any)?.job_title ?? '',
    email: auth.email,
    role: auth.role,
    orgRole: auth.orgRole,
    canEdit: auth.canEdit,
  });
}

// PUT /api/auth/profile — update the logged-in user's own name / job title.
export async function PUT(req: NextRequest) {
  const auth = await guard('user');
  if (auth instanceof NextResponse) return auth;

  const parsed = await parseBody(req, ProfileUpdateSchema);
  if (!parsed.ok) return parsed.response;

  const admin = createAdminSupabase();
  const { error } = await admin
    .from('profiles')
    .update({ full_name: parsed.data.fullName, job_title: parsed.data.jobTitle || null })
    .eq('id', auth.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, fullName: parsed.data.fullName, jobTitle: parsed.data.jobTitle });
}
