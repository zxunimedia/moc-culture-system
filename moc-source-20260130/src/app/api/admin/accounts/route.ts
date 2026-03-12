import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const { email, role, projectId, projectName } = await req.json();

    // 1. Create or ensure project exists
    if (projectId && projectName) {
      const { error: projectError } = await supabaseAdmin
        .from("projects")
        .upsert({ id: projectId, name: projectName, contact_email: email });
      
      if (projectError) throw projectError;
    }

    // 2. Invite user
    // This will send an invitation email with a link to set their password
    const { data: inviteData, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      data: { role, project_id: projectId },
      redirectTo: `${new URL(req.url).origin}/reset-password`,
    });

    if (inviteError) throw inviteError;

    // 3. Create profile entry
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .upsert({
        id: inviteData.user.id,
        role: role,
        project_id: projectId || null,
      });

    if (profileError) throw profileError;

    return NextResponse.json({ success: true, user: inviteData.user });
  } catch (error: any) {
    console.error("Admin account creation error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const { data: profiles, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("*, projects(name)");

    if (profileError) throw profileError;

    return NextResponse.json({ profiles });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
