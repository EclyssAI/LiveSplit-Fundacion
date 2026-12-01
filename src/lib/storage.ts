"use client";
import { createWorkspace, migrateWorkspace, workspaceSchema, type Workspace } from "@/core";

const KEY = "livesplit.workspace.v1";

/** Load the workspace from this browser. Anything that fails validation is discarded, never trusted. */
export function loadWorkspace(): { workspace: Workspace; restored: boolean; discarded: boolean } {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { workspace: createWorkspace(), restored: false, discarded: false };
    const parsed = workspaceSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      localStorage.removeItem(KEY);
      return { workspace: createWorkspace(), restored: false, discarded: true };
    }
    return { workspace: migrateWorkspace(parsed.data as Workspace), restored: true, discarded: false };
  } catch {
    return { workspace: createWorkspace(), restored: false, discarded: true };
  }
}

export function saveWorkspace(ws: Workspace): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(KEY, JSON.stringify(ws));
    return { ok: true };
  } catch {
    return { ok: false, error: "Your browser storage is full, so changes won't survive a reload. Export a CSV to keep them." };
  }
}

export function clearWorkspace(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
