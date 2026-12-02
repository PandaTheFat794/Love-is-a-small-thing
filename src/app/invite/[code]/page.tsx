import { InviteAcceptCard } from "@/components/auth/invite-accept-card";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <InviteAcceptCard code={code} />;
}
