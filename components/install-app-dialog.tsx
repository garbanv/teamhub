"use client";

import { Share, SquarePlus } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** iOS/iPadOS has no install prompt: explain Share → Add to Home Screen. */
export function InstallAppDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Install TeamHub</DialogTitle>
          <DialogDescription>
            Add TeamHub to your Home Screen to open it like an app.
          </DialogDescription>
        </DialogHeader>
        <ol className="flex flex-col gap-3 text-[0.8125rem]">
          <li className="flex items-center gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted">
              <Share className="size-4" />
            </span>
            <span>
              Tap the <strong>Share</strong> button in the browser toolbar.
            </span>
          </li>
          <li className="flex items-center gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted">
              <SquarePlus className="size-4" />
            </span>
            <span>
              Choose <strong>Add to Home Screen</strong>, then tap{" "}
              <strong>Add</strong>.
            </span>
          </li>
        </ol>
      </DialogContent>
    </Dialog>
  );
}
