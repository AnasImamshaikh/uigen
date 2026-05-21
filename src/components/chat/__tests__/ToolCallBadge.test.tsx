import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { getToolCallLabel, ToolCallBadge } from "../ToolCallBadge";

afterEach(() => {
  cleanup();
});

// ── getToolCallLabel pure function tests (no DOM) ──────────────────────────

test("getToolCallLabel: str_replace_editor create", () => {
  expect(
    getToolCallLabel({ state: "call", toolCallId: "1", toolName: "str_replace_editor", args: { command: "create", path: "/components/Card.jsx" } })
  ).toBe("Creating Card.jsx");
});

test("getToolCallLabel: str_replace_editor str_replace", () => {
  expect(
    getToolCallLabel({ state: "call", toolCallId: "1", toolName: "str_replace_editor", args: { command: "str_replace", path: "/components/Card.jsx" } })
  ).toBe("Editing Card.jsx");
});

test("getToolCallLabel: str_replace_editor insert", () => {
  expect(
    getToolCallLabel({ state: "call", toolCallId: "1", toolName: "str_replace_editor", args: { command: "insert", path: "/App.jsx" } })
  ).toBe("Editing App.jsx");
});

test("getToolCallLabel: str_replace_editor view", () => {
  expect(
    getToolCallLabel({ state: "result", toolCallId: "1", toolName: "str_replace_editor", args: { command: "view", path: "/App.jsx" }, result: "..." })
  ).toBe("Reading App.jsx");
});

test("getToolCallLabel: str_replace_editor undo_edit", () => {
  expect(
    getToolCallLabel({ state: "call", toolCallId: "1", toolName: "str_replace_editor", args: { command: "undo_edit", path: "/App.jsx" } })
  ).toBe("Undoing edit to App.jsx");
});

test("getToolCallLabel: file_manager rename", () => {
  expect(
    getToolCallLabel({ state: "call", toolCallId: "1", toolName: "file_manager", args: { command: "rename", path: "/old.jsx" } })
  ).toBe("Renaming old.jsx");
});

test("getToolCallLabel: file_manager delete", () => {
  expect(
    getToolCallLabel({ state: "call", toolCallId: "1", toolName: "file_manager", args: { command: "delete", path: "/old.jsx" } })
  ).toBe("Deleting old.jsx");
});

test("getToolCallLabel: unknown tool falls back to toolName", () => {
  expect(
    getToolCallLabel({ state: "call", toolCallId: "1", toolName: "web_search", args: {} })
  ).toBe("web_search");
});

test("getToolCallLabel: missing path uses 'file'", () => {
  expect(
    getToolCallLabel({ state: "call", toolCallId: "1", toolName: "str_replace_editor", args: { command: "create" } })
  ).toBe("Creating file");
});

test("getToolCallLabel: partial-call with empty args falls back to toolName", () => {
  expect(
    getToolCallLabel({ state: "partial-call", toolCallId: "1", toolName: "str_replace_editor", args: {} })
  ).toBe("str_replace_editor");
});

// ── ToolCallBadge render tests ─────────────────────────────────────────────

test("ToolCallBadge shows spinner (no green dot) during 'call' state", () => {
  const { container } = render(
    <ToolCallBadge
      toolInvocation={{ state: "call", toolCallId: "1", toolName: "str_replace_editor", args: { command: "create", path: "/App.jsx" } }}
    />
  );
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("ToolCallBadge shows spinner (no green dot) during 'partial-call' state", () => {
  const { container } = render(
    <ToolCallBadge
      toolInvocation={{ state: "partial-call", toolCallId: "1", toolName: "str_replace_editor", args: {} }}
    />
  );
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("ToolCallBadge shows green dot during 'result' state", () => {
  const { container } = render(
    <ToolCallBadge
      toolInvocation={{ state: "result", toolCallId: "1", toolName: "str_replace_editor", args: { command: "view", path: "/App.jsx" }, result: "content" }}
    />
  );
  expect(container.querySelector(".bg-emerald-500")).not.toBeNull();
});

test("ToolCallBadge renders friendly label text", () => {
  render(
    <ToolCallBadge
      toolInvocation={{ state: "result", toolCallId: "1", toolName: "str_replace_editor", args: { command: "create", path: "/components/Button.jsx" }, result: "ok" }}
    />
  );
  expect(screen.getByText("Creating Button.jsx")).toBeDefined();
});

test("ToolCallBadge renders fallback label for unknown tool", () => {
  render(
    <ToolCallBadge
      toolInvocation={{ state: "call", toolCallId: "1", toolName: "unknown_tool", args: {} }}
    />
  );
  expect(screen.getByText("unknown_tool")).toBeDefined();
});

test("ToolCallBadge renders delete label for file_manager delete", () => {
  render(
    <ToolCallBadge
      toolInvocation={{ state: "call", toolCallId: "1", toolName: "file_manager", args: { command: "delete", path: "/components/Old.jsx" } }}
    />
  );
  expect(screen.getByText("Deleting Old.jsx")).toBeDefined();
});
