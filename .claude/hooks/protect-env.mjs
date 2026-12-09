#!/usr/bin/env node
// Secrets guard (project level): blocks any tool call that reads, searches,
// edits or shows .env.local, terminal commands included.
// Registered in .claude/settings.json under hooks.PreToolUse.
// Built by https://code.claude.com/docs/en/hooks-guide

let raw = "";
process.stdin.on("data", (chunk) => (raw += chunk));
process.stdin.on("end", () => {
  const { tool_name = "", tool_input: i = {} } = JSON.parse(raw || "{}");
  const shell = tool_name === "Bash" || tool_name === "PowerShell";

  // Where the call points: the command for the terminal, the path or file pattern for file tools.
  const text = (shell
    ? [i.command]
    : [i.file_path, i.notebook_path, i.path, i.glob, tool_name === "Glob" ? i.pattern : ""]
  ).filter(Boolean).join(" ");

  // git commands that only check that the file is ignored may pass (no chained commands).
  if (shell && /^\s*git\s+(status|check-ignore)\b[^;&|`$<>]*$/.test(text)) process.exit(0);

  // .env.local itself, or a wildcard like .env* or .env.* that would match it too.
  if (/\.env\.local|\.env\.?\*/.test(text)) {
    console.error("Blocked: .env.local is the owner's secrets file. Claude may not read, search, edit or show it.");
    process.exit(2);
  }
  process.exit(0);
});
