import { useCallback, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const useSmsAlert = () => {
  const [isSending, setIsSending] = useState(false);
  const smsCooldownRef = useRef(false);

  const triggerSms = useCallback(
    async (
      phoneNumbers: string[],
      options?: {
        silent?: boolean;
        respectCooldown?: boolean;
        cooldownSec?: number;
        message?: string;
      }
    ) => {
      if (phoneNumbers.length === 0) {
        if (!options?.silent) toast.warning("No phone numbers to SMS");
        return;
      }
      if (options?.respectCooldown && smsCooldownRef.current) {
        console.log("SMS cooldown active, skipping");
        return;
      }

      setIsSending(true);
      try {
        const { data, error } = await supabase.functions.invoke(
          "trigger-sms-alert",
          { body: { phoneNumbers, message: options?.message } }
        );
        if (error) throw error;
        if (data?.success) {
          toast.success(
            `💬 SMS sent to ${data.successCount}/${data.totalSms} number(s)`
          );
          if (options?.respectCooldown) {
            smsCooldownRef.current = true;
            setTimeout(() => {
              smsCooldownRef.current = false;
            }, (options.cooldownSec ?? 60) * 1000);
          }
        } else {
          toast.error(data?.error || "Failed to send SMS alerts");
        }
      } catch (e: any) {
        console.error("SMS alert error:", e);
        toast.error(e.message || "Failed to trigger SMS alert");
      } finally {
        setIsSending(false);
      }
    },
    []
  );

  return { triggerSms, isSending };
};
