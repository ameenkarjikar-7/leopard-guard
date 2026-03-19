import { useRef, useState, useCallback } from "react";
import { toast } from "sonner";

export type SerialStatus = "disconnected" | "connected" | "error";

export const useArduinoSerial = () => {
  const portRef = useRef<SerialPort | null>(null);
  const writerRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null);
  const [status, setStatus] = useState<SerialStatus>("disconnected");

  const connect = useCallback(async () => {
    try {
      if (!("serial" in navigator)) {
        toast.error("Web Serial API not supported. Use Chrome or Edge.");
        return;
      }
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: 9600 });
      portRef.current = port;
      const writer = port.writable.getWriter();
      writerRef.current = writer;
      setStatus("connected");
      toast.success("Arduino connected!");
    } catch (e: any) {
      console.error("Serial connect error:", e);
      setStatus("error");
      toast.error("Failed to connect to Arduino");
    }
  }, []);

  const disconnect = useCallback(async () => {
    try {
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
    if (!writerRef.current) return;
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
      await sendCommand(`BUZZ:${durationMs}`);
    },
    [sendCommand]
  );

  return { status, connect, disconnect, triggerBuzzer };
};
