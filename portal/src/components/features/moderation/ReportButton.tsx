"use client";

import { FlagIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import type { ReportTarget } from "@/lib/moderation/reports";
import { ReportDialog } from "./ReportDialog";

export interface ReportButtonProps {
  target: ReportTarget;
  label: string;
}

export const ReportButton = ({ target, label }: ReportButtonProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <FlagIcon aria-hidden />
        {label}
      </Button>
      <ReportDialog target={target} open={open} onOpenChange={setOpen} />
    </>
  );
};
