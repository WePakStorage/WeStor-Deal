import { LegalPage } from "@/components/landing/legal";

export const metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy">
      <h2>What Dreamr stores</h2>
      <p>The workouts, sleep logs, habits, check-ins, journal notes, goals and settings you enter. In local mode this stays in your browser. With an account it is stored in our database, where row-level security limits each record to its owner.</p>
      <h2>What Dreamr shares</h2>
      <p>Nothing, unless you act. Share cards are generated on your device, include only the items you switch on, and never include journal text or health details you leave off.</p>
      <h2>AI coach</h2>
      <p>If the coach is enabled and you use it, a summary of your recent numbers (not your journal or notes) is sent to the AI provider to generate a reply.</p>
      <h2>Payments</h2>
      <p>If you subscribe, payment is handled by Stripe. Dreamr never sees your full card number.</p>
      <h2>Your controls</h2>
      <p>Export everything from Settings as JSON or CSV. Delete your account from Settings, which permanently removes your data.</p>
    </LegalPage>
  );
}
