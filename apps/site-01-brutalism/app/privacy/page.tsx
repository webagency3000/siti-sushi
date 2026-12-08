import { getSiteData } from "@sushi/web/server/data";
import { privacyPolicy } from "@sushi/web/server/legal";
import { Shell, PageHead } from "@/components/Shell";
import { Legal } from "@/components/Legal";

export const metadata = { title: "Privacy policy" };

export default async function PrivacyPage() {
  const { restaurant } = await getSiteData();
  return <Shell><PageHead title="Privacy" /><Legal sections={privacyPolicy(restaurant)} /></Shell>;
}
