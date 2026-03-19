import {
  Cpu,
  Camera,
  Wifi,
  Zap,
  Shield,
  BookOpen,
  Users,
  Target,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const About = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link to="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back
            </Button>
          </Link>
          <div className="h-4 w-px bg-border" />
          <h1 className="text-lg font-bold">Project Documentation</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-10 space-y-12">
        {/* Title */}
        <section className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium">
            <Target className="w-3.5 h-3.5" />
            Final Year Project 2025–26
          </div>
          <h1 className="text-4xl font-bold tracking-tight">
            AI-Powered Leopard Detection &<br />
            <span className="text-primary">Alert System</span>
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            A real-time wildlife monitoring system using Artificial Intelligence and IoT hardware
            to detect leopards in field environments and trigger automated alerts for human safety.
          </p>
        </section>

        {/* Abstract */}
        <section className="stat-card space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            Abstract
          </h2>
          <p className="text-sm text-secondary-foreground leading-relaxed">
            Human-leopard conflict is a growing concern in areas where human settlements overlap
            with leopard habitats. This project presents an AI-based leopard detection and alert
            system that uses a webcam to continuously monitor field areas. The system employs a
            multimodal AI vision model (Google Gemini) accessed through a cloud-based edge function
            to analyze video frames in real-time. When a leopard is detected, the system communicates
            with an Arduino microcontroller via the Web Serial API to activate a buzzer alarm,
            providing an immediate audible warning. The system features configurable scan intervals,
            buzzer duration, and cooldown periods to prevent alert fatigue.
          </p>
        </section>

        {/* Objectives */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Project Objectives</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {[
              "Develop an AI model specifically trained to detect leopards while ignoring other animals and humans",
              "Implement real-time video frame analysis using cloud-based vision AI",
              "Design an IoT alert system using Arduino and buzzer for immediate warnings",
              "Create a web-based monitoring dashboard with detection statistics and history",
              "Enable configurable scanning parameters for different field conditions",
              "Minimize false positives through species-specific detection prompting",
            ].map((obj, i) => (
              <div key={i} className="stat-card flex items-start gap-3">
                <span className="text-primary font-bold font-mono text-sm mt-0.5">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="text-sm text-secondary-foreground">{obj}</p>
              </div>
            ))}
          </div>
        </section>

        {/* System Architecture */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold">System Architecture</h2>
          <div className="stat-card">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 py-4">
              {[
                { icon: Camera, label: "Webcam", desc: "Captures field video" },
                { icon: Wifi, label: "Web App", desc: "Processes & sends frames" },
                { icon: Cpu, label: "AI Cloud", desc: "Analyzes with Gemini AI" },
                { icon: Zap, label: "Arduino", desc: "Triggers buzzer alert" },
              ].map((step, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="w-14 h-14 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                      <step.icon className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{step.label}</p>
                      <p className="text-xs text-muted-foreground">{step.desc}</p>
                    </div>
                  </div>
                  {i < 3 && (
                    <div className="hidden md:block text-muted-foreground text-lg">→</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tech Stack */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Technology Stack</h2>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="stat-card space-y-3">
              <h3 className="text-sm font-semibold text-primary">Frontend</h3>
              <ul className="space-y-2 text-sm text-secondary-foreground">
                <li>• React 18 with TypeScript</li>
                <li>• Tailwind CSS for styling</li>
                <li>• Web Serial API for Arduino communication</li>
                <li>• MediaDevices API for webcam access</li>
              </ul>
            </div>
            <div className="stat-card space-y-3">
              <h3 className="text-sm font-semibold text-primary">Backend</h3>
              <ul className="space-y-2 text-sm text-secondary-foreground">
                <li>• Supabase Edge Functions (Deno runtime)</li>
                <li>• Google Gemini 2.5 Flash Vision AI</li>
                <li>• RESTful API architecture</li>
                <li>• Cloud-hosted serverless infrastructure</li>
              </ul>
            </div>
            <div className="stat-card space-y-3">
              <h3 className="text-sm font-semibold text-primary">Hardware</h3>
              <ul className="space-y-2 text-sm text-secondary-foreground">
                <li>• Arduino Uno / Nano microcontroller</li>
                <li>• Active buzzer (5V)</li>
                <li>• USB webcam (640×480 resolution)</li>
                <li>• USB A-to-B cable for serial communication</li>
              </ul>
            </div>
            <div className="stat-card space-y-3">
              <h3 className="text-sm font-semibold text-primary">Communication</h3>
              <ul className="space-y-2 text-sm text-secondary-foreground">
                <li>• Web Serial API (Chrome/Edge)</li>
                <li>• Serial protocol at 9600 baud</li>
                <li>• Command format: BUZZ:&lt;duration_ms&gt;</li>
                <li>• HTTPS for AI API calls</li>
              </ul>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Working Principle</h2>
          <div className="stat-card space-y-4">
            <div className="space-y-3">
              {[
                {
                  step: "1",
                  title: "Frame Capture",
                  desc: "The webcam continuously captures video. At configurable intervals, a single frame is extracted as a JPEG image.",
                },
                {
                  step: "2",
                  title: "AI Analysis",
                  desc: "The frame is sent to a cloud edge function, which forwards it to the Google Gemini vision model with a specialized prompt that only detects leopards.",
                },
                {
                  step: "3",
                  title: "Result Processing",
                  desc: "The AI returns a JSON response with detection status, confidence score, and description. The dashboard updates in real-time.",
                },
                {
                  step: "4",
                  title: "Alert Trigger",
                  desc: "If a leopard is detected and the Arduino is connected, a BUZZ command is sent via serial to activate the buzzer for the configured duration.",
                },
                {
                  step: "5",
                  title: "Cooldown & Repeat",
                  desc: "After a buzzer activation, a cooldown period prevents repeated alarms. The system continues scanning automatically.",
                },
              ].map((item) => (
                <div key={item.step} className="flex gap-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-sm font-bold text-primary font-mono">{item.step}</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{item.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Circuit Diagram */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Circuit Diagram</h2>
          <div className="stat-card font-mono text-sm text-secondary-foreground">
            <pre className="overflow-x-auto whitespace-pre">{`
  ┌─────────────────────┐
  │    Arduino Uno      │
  │                     │
  │  Digital Pin 8 ─────┼──── Buzzer (+) positive leg
  │                     │
  │  GND ───────────────┼──── Buzzer (−) negative leg
  │                     │
  │  USB Port ──────────┼──── USB Cable to Laptop
  └─────────────────────┘
  
  Components:
  • Active Buzzer (5V) — Pin 8 → (+), GND → (−)
  • USB Cable — Arduino → Laptop (data + power)
  • Webcam — USB → Laptop (separate port)
            `}</pre>
          </div>
        </section>

        {/* Team */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            Project Team
          </h2>
          <div className="stat-card">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-sm font-semibold text-foreground">Student Name</p>
                <p className="text-xs text-muted-foreground">B.Tech / B.E. — Computer Science</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-sm font-semibold text-foreground">Guide Name</p>
                <p className="text-xs text-muted-foreground">Professor, Dept. of CSE</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              College Name • Academic Year 2025–26
            </p>
          </div>
        </section>

        {/* Future Scope */}
        <section className="space-y-4 pb-10">
          <h2 className="text-xl font-bold">Future Scope</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {[
              { icon: Shield, text: "SMS/Email alerts for remote notification" },
              { icon: Cpu, text: "Edge AI processing with Raspberry Pi for offline detection" },
              { icon: Camera, text: "Multi-camera support for wider area coverage" },
              { icon: Zap, text: "Solar-powered deployment for remote field stations" },
            ].map((item, i) => (
              <div key={i} className="stat-card flex items-center gap-3">
                <item.icon className="w-5 h-5 text-primary shrink-0" />
                <p className="text-sm text-secondary-foreground">{item.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default About;
