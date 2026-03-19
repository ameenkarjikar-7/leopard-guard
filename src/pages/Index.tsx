import WebcamDetector from "@/components/WebcamDetector";
import { ScanSearch } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border py-5 px-4">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center">
            <ScanSearch className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Leopard Detector</h1>
            <p className="text-xs text-muted-foreground">AI-powered real-time leopard detection via webcam</p>
          </div>
        </div>
      </header>

      <main className="py-8 px-4">
        <WebcamDetector />
      </main>
    </div>
  );
};

export default Index;
