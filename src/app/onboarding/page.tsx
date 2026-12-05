import { OnboardingForm } from "@/components/auth/onboarding-form";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextPath = params.next ?? "/";

  return <OnboardingForm nextPath={nextPath} />;
}
