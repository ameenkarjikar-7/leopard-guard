import { useCallback, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const useCallAlert = () => {
  const [isCalling, setIsCalling] = useState(false);
  const callCooldownRef = useRef(false);

  const triggerCall = useCallback(
    async (phoneNumbers: string[], options?: { silent?: boolean; respectCooldown?: boolean; cooldownSec?: number }) => {
      if (phoneNumbers.length === 0) {
        if (!options?.silent) toast.warning("No phone numbers to call");
        return;
      }
      if (options?.respectCooldown && callCooldownRef.current) {
        console.log("Call cooldown active, skipping");
        return;
      }

      setIsCalling(true);
      try {
        const { data, error } = await supabase.functions.invoke(
          "trigger-call-alert",
          { body: { phoneNumbers } }
        );
        if (error) throw error;
        if (data?.success) {
          toast.success(
            `📞 Alert call placed to ${data.successCount}/${data.totalCalls} number(s)`
          );
          if (options?.respectCooldown) {
            callCooldownRef.current = true;
            setTimeout(() => {
              callCooldownRef.current = false;
            }, (options.cooldownSec ?? 60) * 1000);
          }
        } else {
          toast.error(data?.error || "Failed to place alert calls");
        }
      } catch (e: any) {
        console.error("Call alert error:", e);
        toast.error(e.message || "Failed to trigger call alert");
      } finally {
        setIsCalling(false);
      }
    },
    []
  );

  return { triggerCall, isCalling };
};