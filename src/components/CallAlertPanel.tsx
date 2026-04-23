import { useState } from "react";
import { Phone, PhoneCall, Plus, Trash2, PhoneOff, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

type Props = {
  phoneNumbers: string[];
  setPhoneNumbers: (nums: string[]) => void;
  callAlertsEnabled: boolean;
  setCallAlertsEnabled: (v: boolean) => void;
  onTestCall: () => void;
  isCalling: boolean;
  smsAlertsEnabled: boolean;
  setSmsAlertsEnabled: (v: boolean) => void;
  onTestSms: () => void;
  isSendingSms: boolean;
};

const E164_REGEX = /^\+[1-9]\d{6,14}$/;

const CallAlertPanel = ({
  phoneNumbers,
  setPhoneNumbers,
  callAlertsEnabled,
  setCallAlertsEnabled,
  onTestCall,
  isCalling,
  smsAlertsEnabled,
  setSmsAlertsEnabled,
  onTestSms,
  isSendingSms,
}: Props) => {
  const [newNumber, setNewNumber] = useState("");

  const addNumber = () => {
    const trimmed = newNumber.trim();
    if (!trimmed) return;
    if (!E164_REGEX.test(trimmed)) {
      toast.error("Use international format e.g. +919876543210");
      return;
    }
    if (phoneNumbers.includes(trimmed)) {
      toast.warning("Number already added");
      return;
    }
    setPhoneNumbers([...phoneNumbers, trimmed]);
    setNewNumber("");
    toast.success("Number added to alert list");
  };

  const removeNumber = (n: string) => {
    setPhoneNumbers(phoneNumbers.filter((x) => x !== n));
  };

  return (
    <div className="stat-card space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PhoneCall className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Call Alerts</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {callAlertsEnabled ? "On" : "Off"}
          </span>
          <Switch
            checked={callAlertsEnabled}
            onCheckedChange={setCallAlertsEnabled}
          />
        </div>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Auto-call these numbers when a leopard is detected. A multilingual
        warning (English, Hindi, Marathi) will be played.
      </p>

      {/* SMS toggle */}
      <div className="flex items-center justify-between p-2 rounded-md bg-muted/40 border border-border">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-primary" />
          <span className="text-xs font-medium text-foreground">SMS Alerts</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {smsAlertsEnabled ? "On" : "Off"}
          </span>
          <Switch
            checked={smsAlertsEnabled}
            onCheckedChange={setSmsAlertsEnabled}
          />
        </div>
      </div>

      {/* Add number */}
      <div className="flex gap-2">
        <Input
          type="tel"
          placeholder="+919876543210"
          value={newNumber}
          onChange={(e) => setNewNumber(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") addNumber();
          }}
          className="h-9 text-sm font-mono"
        />
        <Button onClick={addNumber} size="sm" variant="outline">
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {/* List */}
      {phoneNumbers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-4 text-center border border-dashed border-border rounded-lg">
          <PhoneOff className="w-5 h-5 text-muted-foreground mb-1.5" />
          <p className="text-xs text-muted-foreground">No recipients added</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-40 overflow-y-auto">
          {phoneNumbers.map((n) => (
            <div
              key={n}
              className="flex items-center justify-between gap-2 p-2 rounded-md bg-muted/50 border border-border"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Phone className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="text-sm font-mono text-foreground truncate">
                  {n}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeNumber(n)}
                className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Button
        onClick={onTestCall}
        disabled={isCalling || phoneNumbers.length === 0}
        variant="outline"
        size="sm"
        className="w-full"
      >
        <PhoneCall className="w-3.5 h-3.5 mr-1.5" />
        {isCalling ? "Calling…" : "Send Test Call"}
      </Button>

      <Button
        onClick={onTestSms}
        disabled={isSendingSms || phoneNumbers.length === 0}
        variant="outline"
        size="sm"
        className="w-full"
      >
        <MessageSquare className="w-3.5 h-3.5 mr-1.5" />
        {isSendingSms ? "Sending…" : "Send Test SMS"}
      </Button>
    </div>
  );
};

export default CallAlertPanel;