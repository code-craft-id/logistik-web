"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";

/**
 * DRS Status as on the provider's Tambah DRS form: "Tujuan" delivers to
 * the receivers, "Agent" hands the sheet to an agent, picked next to it.
 */
export function DrsTargetFields({
  agents,
  selectClass,
}: {
  agents: { id: number; name: string }[];
  selectClass: string;
}) {
  const [target, setTarget] = useState("");
  return (
    <>
      <div className="min-w-0 space-y-2">
        <Label htmlFor="drs-status">Status</Label>
        <select
          id="drs-status"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          className={selectClass}
        >
          <option value="">Select Status ...</option>
          <option value="Tujuan">Tujuan</option>
          <option value="Agent">Agent</option>
        </select>
      </div>
      {target === "Agent" && (
        <div className="min-w-0 space-y-2">
          <Label htmlFor="drs-agent">Agen *</Label>
          <select
            id="drs-agent"
            name="agentId"
            required
            defaultValue=""
            className={selectClass}
          >
            <option value="">Select Agent ...</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}
