import { DreamrProvider } from "@/components/app/provider";

export const metadata = { title: "Welcome" };

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <DreamrProvider requireOnboarded={false}>{children}</DreamrProvider>;
}
