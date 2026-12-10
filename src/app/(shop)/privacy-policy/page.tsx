import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";
export const metadata: Metadata = { title: "Privacy policy" };
export default function Page() {
  return (<InfoPage title="Privacy policy" legal={true}><p>We collect only the details needed to process and deliver your order, such as name, contact details and address. Marketing emails are sent only with your consent, and you can withdraw it at any time.</p><h2>Your rights</h2><p>You can ask to see, correct or delete your personal data by contacting us.</p></InfoPage>);
}
