import { LegalPage } from "@/components/landing/legal";

export const metadata = { title: "Terms" };

export default function Terms() {
  return (
    <LegalPage title="Terms">
      <h2>Not medical advice</h2>
      <p>Dreamr is a personal tracking and motivation tool. It does not diagnose, treat or prevent any condition. Consult a qualified professional before changing your training, sleep or health routines.</p>
      <h2>Your account</h2>
      <p>Keep your sign-in details safe. You are responsible for the content you log.</p>
      <h2>Subscriptions</h2>
      <p>Pro renews automatically until cancelled. You can cancel at any time from Membership; access continues until the end of the paid period.</p>
      <h2>Changes</h2>
      <p>We may update these terms and will tell you in the app when we do.</p>
    </LegalPage>
  );
}
