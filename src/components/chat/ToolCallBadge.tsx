"use client";

import { Loader2, FilePlus, Pencil, Eye, Undo2, Trash2, FileCode } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ToolInvocation } from "ai";

function getFilename(args: any): string {
  const path: unknown = args?.path;
  if (typeof path !== "string" || path.trim() === "") return "file";
  const parts = path.replace(/\\/g, "/").split("/").filter(Boolean);
  return parts[parts.length - 1] ?? "file";
}

export function getToolCallLabel(toolInvocation: ToolInvocation): string {
  const { toolName, args } = toolInvocation;
  const filename = getFilename(args);

  if (toolName === "str_replace_editor") {
    switch (args?.command) {
      case "create":      return `Creating ${filename}`;
      case "str_replace": return `Editing ${filename}`;
      case "insert":      return `Editing ${filename}`;
      case "view":        return `Reading ${filename}`;
      case "undo_edit":   return `Undoing edit to ${filename}`;
      default:            return toolName;
    }
  }

  if (toolName === "file_manager") {
    switch (args?.command) {
      case "rename": return `Renaming ${filename}`;
      case "delete": return `Deleting ${filename}`;
      default:       return toolName;
    }
  }

  return toolName;
}

function getToolIcon(toolInvocation: ToolInvocation): LucideIcon {
  const { toolName, args } = toolInvocation;
  if (toolName === "str_replace_editor") {
    switch (args?.command) {
      case "create":      return FilePlus;
      case "str_replace":
      case "insert":      return Pencil;
      case "view":        return Eye;
      case "undo_edit":   return Undo2;
    }
  }
  if (toolName === "file_manager" && args?.command === "delete") return Trash2;
  return FileCode;
}

export function ToolCallBadge({ toolInvocation }: { toolInvocation: ToolInvocation }) {
  const label = getToolCallLabel(toolInvocation);
  const Icon = getToolIcon(toolInvocation);
  const isDone = toolInvocation.state === "result";

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {isDone ? (
        <div className="w-2 h-2 rounded-full bg-emerald-500" />
      ) : (
        <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
      )}
      <Icon className="w-3 h-3 text-neutral-500" />
      <span className="text-neutral-700">{label}</span>
    </div>
  );
}
