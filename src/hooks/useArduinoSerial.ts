import { useRef, useState, useCallback } from "react";
import { toast } from "sonner";

export type SerialStatus = "disconnected" | "connected" | "connecting" | "error";

export const useArduinoSerial = () => {
  const portRef = useRef<any>(null);
  const writerRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null);
  const readyRef = useRef(false);
  const [status, setStatus] = useState<SerialStatus>("disconnected");

  const connect = useCallback(async () => {
    try {
      if (!("serial" in navigator)) {
        toast.error("Web Serial API not supported. Use Chrome or Edge.");
        return;
      }
      setStatus("connecting");
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: 9600 });
      portRef.current = port;

      // Arduino resets on serial open (DTR). Wait for bootloader to finish.
      readyRef.current = false;
      toast.info("Waiting for Arduino to initialize...");
      await new Promise((r) => setTimeout(r, 2500));

      const writer = port.writable.getWriter();
      writerRef.current = writer;

      // Send a handshake ping to confirm communication
      const encoder = new TextEncoder();
      await writer.write(encoder.encode("PING\n"));

      readyRef.current = true;
      setStatus("connected");
      toast.success("Arduino connected and ready!");
    } catch (e: any) {
      console.error("Serial connect error:", e);
      setStatus("error");
      if (e.name !== "NotFoundError") {
        toast.error("Failed to connect to Arduino");
      }
    }
  }, []);

  const disconnect = useCallback(async () => {
    try {
      readyRef.current = false;
      if (writerRef.current) {
        writerRef.current.releaseLock();
        writerRef.current = null;
      }
      if (portRef.current) {
        await portRef.current.close();
        portRef.current = null;
      }
      setStatus("disconnected");
      toast.info("Arduino disconnected");
    } catch (e) {
      console.error("Serial disconnect error:", e);
    }
  }, []);

  const sendCommand = useCallback(async (command: string) => {
    if (!writerRef.current || !readyRef.current) {
      console.warn("Arduino not ready, skipping command:", command);
      return;
    }
    try {
      const encoder = new TextEncoder();
      await writerRef.current.write(encoder.encode(command + "\n"));
    } catch (e) {
      console.error("Serial write error:", e);
      toast.error("Failed to send command to Arduino");
    }
  }, []);

  const triggerBuzzer = useCallback(
    async (durationMs: number) => {
      if (!readyRef.current) {
        toast.warning("Arduino not ready yet. Please wait.");
        return;
      }
      await sendCommand(`BUZZ:${durationMs}`);
    },
    [sendCommand]
  );

  return { status, connect, disconnect, triggerBuzzer };
};
