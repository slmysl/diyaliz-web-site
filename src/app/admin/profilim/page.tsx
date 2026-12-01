import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-session";
import { getAdminProfile } from "@/lib/admin-server-data";
import ProfileForm from "./ProfileForm";

export const instant = false;

export default async function ProfilePage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/giris");

  const profile = await getAdminProfile(session.adminId);

  if (!profile?.isActive) redirect("/admin/giris");

  return <ProfileForm initialProfile={profile} />;
}
