"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function NewBoardButton({
  workspaceId,
  workspaceSlug,
  variant = "default",
  label = "New board",
}: {
  workspaceId: string;
  workspaceSlug: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  label?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  async function create() {
    if (loading) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/whiteboards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await response.json()) as {
        board?: { id: string };
        error?: string;
      };
      if (!response.ok || !data.board) {
        throw new Error(data.error || "Could not create the board.");
      }
      router.push(`/w/${workspaceSlug}/whiteboards/${data.board.id}`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not create the board.",
      );
      setLoading(false);
    }
  }

  return (
    <Button variant={variant} size="sm" onClick={create} disabled={loading}>
      {loading ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <Plus className="size-3.5" />
      )}
      {label}
    </Button>
  );
}
