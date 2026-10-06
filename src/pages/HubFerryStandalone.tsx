import FerryBackground from "@/components/FerryBackground";

export default function HubFerryStandalone() {
  return (
    <main
      className="hub-theme-excluded relative min-h-screen overflow-hidden bg-background"
      data-theme-exclude="true"
      data-testid="hub-ferry-standalone-page"
    >
      <FerryBackground />
    </main>
  );
}
