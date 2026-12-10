import { DreamrProvider } from "@/components/app/provider";
import { Shell } from "@/components/app/shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <DreamrProvider>
      <Shell>{children}</Shell>
    </DreamrProvider>
  );
}
