import FerryBackground from "@/components/FerryBackground";
import { Button } from "@/components/ui/button";
import { ErrorBoundary } from "react-error-boundary";

export default function HubFerryStandalone() {
  return (
    <main
      className="hub-theme-excluded relative min-h-screen overflow-hidden bg-background"
      data-theme-exclude="true"
      data-testid="hub-ferry-standalone-page"
    >
      <ErrorBoundary
        fallbackRender={() => (
          <div className="fixed inset-0 flex items-center justify-center bg-background text-foreground" role="alert">
            <Button onClick={() => window.location.reload()}>Relancer le Hub</Button>
          </div>
        )}
        onError={() => window.setTimeout(() => window.location.reload(), 1200)}
      >
        <FerryBackground />
      </ErrorBoundary>
    </main>
  );
}
