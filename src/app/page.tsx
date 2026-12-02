import { MissYouButton } from "@/components/today/miss-you-button";
import { TodayHero } from "@/components/today/today-hero";
import { TodaySummary } from "@/components/today/today-summary";

export default function TodayPage() {
  return (
    <div className="space-y-5">
      <TodayHero />

      <MissYouButton />

      <TodaySummary />
    </div>
  );
}
