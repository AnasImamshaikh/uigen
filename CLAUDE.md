# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# First-time setup: installs deps, generates Prisma client, runs migrations
npm run setup

# Development server (Turbopack)
npm run dev

# Background dev server (logs to logs.txt)
npm run dev:daemon

# Build for production
npm run build

# Lint
npm run lint

# Run all tests
npm test

# Run a single test file
npx vitest run src/components/chat/__tests__/ChatInterface.test.tsx

# Reset the database
npm run db:reset

# After modifying prisma/schema.prisma
npx prisma migrate dev
npx prisma generate
```

## Environment

Copy `.env` and set:
- `ANTHROPIC_API_KEY` — without it the app falls back to `MockLanguageModel` in `src/lib/provider.ts`, which returns static pre-canned components. The real model is `claude-3-7-sonnet-latest`.
- `JWT_SECRET` — defaults to `"development-secret-key"` if unset; must be set in production.

## Architecture

UIGen is a Next.js 15 App Router app where users chat with Claude to generate React components that are previewed live in an iframe — no files are ever written to disk.

### The virtual file system

`src/lib/file-system.ts` — `VirtualFileSystem` is a pure in-memory tree of `FileNode` objects (`type: "file" | "directory"`). It is the source of truth for all generated code. It serializes/deserializes to/from plain JSON for persistence and for passing to the API route. The Prisma client is generated to `src/generated/prisma` (non-standard location configured in `prisma/schema.prisma`).

`src/lib/contexts/file-system-context.tsx` — React context wrapping `VirtualFileSystem`. All UI components interact with the FS through `useFileSystem()`. The context also owns `handleToolCall()`, which is the bridge that applies AI tool-call results (file creates/edits/renames/deletes) to the live VFS in real time as the stream arrives.

### The AI chat loop

`src/app/api/chat/route.ts` — the single POST endpoint. It:
1. Deserializes the VFS from the request body (via `deserializeFromNodes`).
2. Calls `streamText` (Vercel AI SDK) with two tools: `str_replace_editor` (create/str_replace/insert) and `file_manager` (rename/delete).
3. On finish, if a `projectId` is provided and the user is authenticated, saves the full message history and serialized VFS to the `Project` row in SQLite.

Because the VFS is reconstructed fresh for each request, the client **must always send the current file state** (`fileSystem.serialize()`) with every message. This happens automatically via `body` in the `useAIChat` call in `src/lib/contexts/chat-context.tsx`.

`src/lib/tools/str-replace.ts` and `src/lib/tools/file-manager.ts` — server-side tool definitions that receive a `VirtualFileSystem` instance and operate on it during the stream.

**System prompt constraints** (enforced in route.ts): every project must have `/App.jsx` as the entry point with a default export; all styling must use Tailwind (no hardcoded styles); local file imports must use the `@/` alias.

### Live preview pipeline

`src/lib/transform/jsx-transformer.ts` — client-side only. When the VFS changes:
1. `transformJSX` uses `@babel/standalone` to compile each `.jsx/.tsx` file to plain JS.
2. `createImportMap` builds a browser [import map](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/script/type/importmap): local files become blob URLs, third-party imports are routed to `esm.sh`, and `@/` aliases are resolved.
3. `createPreviewHTML` produces a full HTML document that includes the import map, injects Tailwind via CDN, and mounts the component from `/App.jsx` (or the first detected entry point). Syntax errors are displayed inline in the preview rather than crashing.

`src/components/preview/PreviewFrame.tsx` — renders an `<iframe srcdoc={...}>` and re-runs the pipeline whenever `refreshTrigger` increments in the file system context.

### Auth and persistence

Auth is JWT-based (no NextAuth). `src/lib/auth.ts` issues/verifies HS256 tokens stored in an `httpOnly` cookie (7-day expiry). `src/middleware.ts` protects `/api/projects` and `/api/filesystem` routes.

Anonymous users can generate components but projects are only saved for authenticated users. `src/lib/anon-work-tracker.ts` tracks work done before sign-in so it can be saved on registration.

Prisma models: `User` (email + bcrypt password) and `Project` (stores `messages` and `data` as JSON strings — the full chat history and serialized VFS respectively). `userId` on `Project` is optional to support anonymous project creation.

### Testing

Tests use Vitest with jsdom environment and `@testing-library/react`. The config (`vitest.config.mts`) resolves TypeScript path aliases via `vite-tsconfig-paths`.

### Path aliases

`@/` maps to `src/` (TypeScript path alias). Inside the virtual file system the AI also uses `@/` to reference generated files — `createImportMap` handles resolving this alias for blob URLs at preview time.
