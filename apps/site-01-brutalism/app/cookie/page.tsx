import { getSiteData } from "@sushi/web/server/data";
import { cookiePolicy } from "@sushi/web/server/legal";
import { Shell, PageHead } from "@/components/Shell";
import { Legal } from "@/components/Legal";

export const metadata = { title: "Cookie policy" };

export default async function CookiePage() {
  const { restaurant } = await getSiteData();
  return <Shell><PageHead title="Cookie" /><Legal sections={cookiePolicy(restaurant)} /></Shell>;
}
