import type { AgentFeedbackMode } from "@t3tools/contracts";

import type { ProviderAdapterV2RuntimePolicy } from "./ProviderAdapter.ts";

/** None while agent feedback is off, so users who never opt in pay no context for it. */
const AGENT_FEEDBACK_INSTRUCTIONS = {
  off: "",
  "on-request": "Use `t3_feedback` only when the user asks you to send T3 feedback.",
  auto: "`t3_feedback` reports are wanted and cheap. Send one, then continue, when a T3 tool or `t3` command fails or gives a wrong result, the user corrects how you use KQ Code, or a T3 capability you looked for is missing. Once per problem; also when the user asks. Only about KQ Code, never the user's code or other tools.",
} satisfies Record<AgentFeedbackMode, string>;

/** Session-invariant; harnesses with a native system-prompt append can carry it once per session. */
export const PULL_REQUEST_LINKING_INSTRUCTIONS = `<pull_request_linking>
Link each PR you create, take over, or push to: link_pull_request, or link_pull_requests for several, full URL, every stack layer, as your next call. Host tools don't link for you. If linking fails, say so. Skip PRs you only read or review and PRs named only as background. Call watch_pull_request when asked to monitor or babysit, or when work you were asked to do, such as a merge, still waits on checks or reviews, even after an earlier unwatch. Finish any needed branch update and push first, then watch and end your turn. Otherwise act now or hand back. Delegated children never watch, even if the brief says babysit. After PR work, a child's last line is: PR <full URL>, head <SHA>, checks and reviews <state>. Links and watches persist across pushes. For PR waits, no sleep, loops, gh --watch, Monitor or ScheduleWakeup. Before handback, call unwatch_pull_request on any PR you watch. When pull_request_* tools are listed, use them, ci_logs and ci_rerun for PRs and checks, not forge CLIs, unless the user asks. pull_request_create links for you.
If available, call link_issue for each issue you take on or file, even via CLI; skip issues you only read.
</pull_request_linking>`;

/** Omit model and effort when the harness manages them dynamically. */
export function buildRuntimeInstructions(runtime: {
  readonly harness: string;
  readonly agentFeedback?: AgentFeedbackMode;
  readonly model?: string | undefined;
  readonly modelName?: string | undefined;
  readonly reasoningEffort?: string | undefined;
  /** False when the session's system prompt already carries the linking instructions. */
  readonly pullRequestLinking?: boolean;
  /** Adds the folder list of a multi-folder thread and project subagent routes. */
  readonly runtimePolicy?:
    | Pick<
        ProviderAdapterV2RuntimePolicy,
        "cwd" | "workspace" | "subagentRoutes" | "subagentRoutingRules"
      >
    | undefined;
}): string {
  const harness = toSingleLine(runtime.harness);
  const model = toSingleLine(runtime.model ?? "");
  const modelName = toSingleLine(runtime.modelName ?? "");
  const effort = toSingleLine(runtime.reasoningEffort ?? "");
  const modelLabel =
    modelName && modelName !== model ? `${modelName} (model slug: ${model})` : model;
  const modelInfo = model && model !== "auto" && model !== "default" ? `, as ${modelLabel}` : "";
  const effortInfo = effort ? ` with ${effort} reasoning effort` : "";
  const runtimeInfo = `<runtime_info>In case you're asked: you are running in KQ Code through the ${harness} harness${modelInfo}${effortInfo}. No need to mention this otherwise. You can embed images, video, and audio using Markdown image syntax with absolute file paths. Link every other file you cite or produce by its absolute path, as in [http.ts:42](/abs/path/http.ts:42), so the user can open it in KQ Code's files viewer.</runtime_info>`;
  const feedbackLine = AGENT_FEEDBACK_INSTRUCTIONS[runtime.agentFeedback ?? "off"];
  const feedback = feedbackLine ? `\n${feedbackLine}` : "";
  const workspace =
    runtime.runtimePolicy === undefined ? "" : buildWorkspaceInstructions(runtime.runtimePolicy);
  const subagentRoutes =
    runtime.runtimePolicy === undefined
      ? ""
      : buildSubagentRoutesInstructions(runtime.runtimePolicy);
  const linked =
    runtime.pullRequestLinking === false
      ? runtimeInfo
      : `${runtimeInfo}\n\n${PULL_REQUEST_LINKING_INSTRUCTIONS}`;
  return [
    linked + feedback,
    ...(workspace === "" ? [] : [workspace]),
    ...(subagentRoutes === "" ? [] : [subagentRoutes]),
  ].join("\n\n");
}

function toSingleLine(value: string): string {
  return value.replaceAll(/\s+/g, " ").trim();
}

// Codex truncates context entries over 4,000 bytes, and this block is sent as its own entry.
const WORKSPACE_INSTRUCTIONS_MAX_BYTES = 3_600;
const FOLDER_NAME_MAX_LENGTH = 64;
// Control characters and Unicode line separators would let a name or path add lines.
const LINE_BREAKING = /[\p{Cc}\p{Zl}\p{Zp}]/gu;
const textEncoder = new TextEncoder();

const byteLength = (value: string) => textEncoder.encode(value).length;

/** Names come from users and disk; keep each one a short label that cannot close the block. */
function folderLabel(name: string): string {
  const label = Array.from(
    name.replaceAll(LINE_BREAKING, " ").replaceAll(/[<>`]/g, " ").replaceAll(/\s+/g, " ").trim(),
  );
  if (label.length === 0) return "folder";
  return label.length > FOLDER_NAME_MAX_LENGTH
    ? `${label.slice(0, FOLDER_NAME_MAX_LENGTH - 1).join("")}…`
    : label.join("");
}

const folderPath = (value: string) =>
  value.replaceAll(LINE_BREAKING, "?").replaceAll("<", "‹").replaceAll(">", "›");

/** Lists a multi-folder thread's folders. Empty for single-folder threads, so their text is unchanged. */
export function buildWorkspaceInstructions(
  runtimePolicy: Pick<ProviderAdapterV2RuntimePolicy, "cwd" | "workspace">,
): string {
  const workspace = runtimePolicy.workspace;
  if (workspace === undefined || workspace.folders.length === 0) return "";
  const head = [
    "<workspace_folders>",
    "This project spans several folders. Each Git repository has its own history and branches: run Git commands inside the repository you change, and commit each one separately.",
    ...(runtimePolicy.cwd === null
      ? []
      : [`- Your working directory: ${folderPath(runtimePolicy.cwd)}`]),
  ];
  const tail = ["</workspace_folders>"];
  const entries = workspace.folders.map(
    (folder) =>
      `- ${folderLabel(folder.name)} (${folder.isGitRepository ? "Git repository" : "folder"}): ${folderPath(folder.path)}`,
  );
  // Reserve room for the line that counts folders left out.
  let budget = WORKSPACE_INSTRUCTIONS_MAX_BYTES - byteLength([...head, ...tail].join("\n")) - 32;
  const shown: Array<string> = [];
  for (const entry of entries) {
    budget -= byteLength(entry) + 1;
    if (budget < 0) break;
    shown.push(entry);
  }
  const hidden = entries.length - shown.length;
  return [...head, ...shown, ...(hidden > 0 ? [`- Not listed: ${hidden} more`] : []), ...tail].join(
    "\n",
  );
}

// Codex truncates context entries over 4,000 bytes; keep the route block comfortably under that cap.
const SUBAGENT_ROUTES_INSTRUCTIONS_MAX_BYTES = 3_600;
const SUBAGENT_ROUTING_RULES_MIN_SHARED_BYTES = 1_800;
const SUBAGENT_ROUTE_DESCRIPTION_PROMPT_MAX_LENGTH = 240;
// Control characters other than tab and newline cannot appear inside the multi-line rules prompt.
const NON_NEWLINE_CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

function sanitizeRouteField(value: string, maxLength: number): string {
  const chars = Array.from(
    value.replaceAll(LINE_BREAKING, " ").replaceAll(/[<>`]/g, " ").replaceAll(/\s+/g, " ").trim(),
  );
  if (chars.length <= maxLength) return chars.join("");
  return `${chars.slice(0, maxLength - 1).join("")}…`;
}

function sanitizeRoutingRules(value: string): string {
  return value
    .replaceAll("\r\n", "\n")
    .replaceAll(/[\r\u2028\u2029]/g, "\n")
    .replaceAll(NON_NEWLINE_CONTROL_CHARS, " ")
    .replaceAll("<", "‹")
    .replaceAll(">", "›")
    .replaceAll("`", "'")
    .trim();
}

function truncateUtf8(value: string, maxBytes: number): string {
  if (maxBytes <= 0) return "";
  if (byteLength(value) <= maxBytes) return value;
  const ellipsis = "…";
  const ellipsisBytes = byteLength(ellipsis);
  if (maxBytes <= ellipsisBytes) return "";
  const limit = maxBytes - ellipsisBytes;
  let used = 0;
  let result = "";
  for (const char of value) {
    const charBytes = byteLength(char);
    if (used + charBytes > limit) break;
    result += char;
    used += charBytes;
  }
  return `${result.trimEnd()}${ellipsis}`;
}

function formatRouteTargetHint(route: {
  readonly providerInstanceId: string | null;
  readonly model: string | null;
}): string {
  if (route.providerInstanceId === null) return "provider & model: primary decides";
  if (route.model === null) {
    return `provider: ${sanitizeRouteField(route.providerInstanceId, 64)}, model: primary decides`;
  }
  return `${sanitizeRouteField(route.providerInstanceId, 64)} / ${sanitizeRouteField(route.model, 96)}`;
}

/** Lists project subagent routing rules and enabled routes. Empty when neither is configured, costing zero context bytes. */
export function buildSubagentRoutesInstructions(
  runtimePolicy: Pick<ProviderAdapterV2RuntimePolicy, "subagentRoutes" | "subagentRoutingRules">,
): string {
  const routes = runtimePolicy.subagentRoutes ?? [];
  const rawRules = runtimePolicy.subagentRoutingRules;
  const sanitizedRules = rawRules === undefined ? "" : sanitizeRoutingRules(rawRules);
  const hasRules = sanitizedRules.length > 0;
  const hasRoutes = routes.length > 0;
  if (!hasRules && !hasRoutes) return "";

  const openTag = "<subagent_routes>";
  const closeTag = "</subagent_routes>";
  const rulesHeader = "General subagent delegation rules (apply on every turn):";
  const routesHeader =
    "Project subagent routes for `delegate_task`. Choose a route by its description and pass `route` by name. Omit provider/model unless the route leaves them to you:";

  if (!hasRoutes) {
    const fixedBytes = byteLength(`${openTag}\n${rulesHeader}\n\n${closeTag}`);
    const rulesText = truncateUtf8(
      sanitizedRules,
      SUBAGENT_ROUTES_INSTRUCTIONS_MAX_BYTES - fixedBytes,
    );
    return [openTag, rulesHeader, rulesText, closeTag].join("\n");
  }

  const entries = routes.map(
    (route) =>
      `- ${sanitizeRouteField(route.name, 64)} [${formatRouteTargetHint(route)}]: ${sanitizeRouteField(route.description, SUBAGENT_ROUTE_DESCRIPTION_PROMPT_MAX_LENGTH)}`,
  );
  const overflowSuffix = (hiddenCount: number) =>
    `- Not listed: ${hiddenCount} more (call orchestrator_capabilities for the full list)`;
  const maxOverflowBytes = byteLength(overflowSuffix(entries.length)) + 1;

  const head: Array<string> = [openTag];
  if (hasRules) {
    const allRoutesBytes = entries.reduce((sum, entry) => sum + byteLength(entry) + 1, 0);
    const fixedBytes =
      byteLength(`${openTag}\n${rulesHeader}\n\n\n${routesHeader}\n${closeTag}`) + maxOverflowBytes;
    const availableForContent = Math.max(0, SUBAGENT_ROUTES_INSTRUCTIONS_MAX_BYTES - fixedBytes);
    const rulesMaxBytes =
      byteLength(sanitizedRules) + allRoutesBytes <= availableForContent
        ? availableForContent
        : Math.max(
            Math.min(SUBAGENT_ROUTING_RULES_MIN_SHARED_BYTES, availableForContent),
            availableForContent - allRoutesBytes,
          );
    const rulesText = truncateUtf8(sanitizedRules, rulesMaxBytes);
    head.push(rulesHeader, rulesText, "", routesHeader);
  } else {
    head.push(routesHeader);
  }

  const tail = [closeTag];
  let budget =
    SUBAGENT_ROUTES_INSTRUCTIONS_MAX_BYTES -
    byteLength([...head, ...tail].join("\n")) -
    maxOverflowBytes;
  const shown: Array<string> = [];
  for (const entry of entries) {
    budget -= byteLength(entry) + 1;
    if (budget < 0) break;
    shown.push(entry);
  }
  const hidden = entries.length - shown.length;
  return [...head, ...shown, ...(hidden > 0 ? [overflowSuffix(hidden)] : []), ...tail].join("\n");
}

/** Standalone general subagent routing rules block for adapters that deduplicate runtimeInstructions across turns. */
export function buildSubagentRoutingRulesInstructions(
  runtimePolicy: Pick<ProviderAdapterV2RuntimePolicy, "subagentRoutingRules">,
): string {
  const rawRules = runtimePolicy.subagentRoutingRules;
  const sanitizedRules = rawRules === undefined ? "" : sanitizeRoutingRules(rawRules);
  if (sanitizedRules.length === 0) return "";
  const openTag = "<subagent_routing_rules>";
  const closeTag = "</subagent_routing_rules>";
  const header = "General subagent delegation rules (apply on every turn):";
  const fixedBytes = byteLength(`${openTag}\n${header}\n\n${closeTag}`);
  const rulesText = truncateUtf8(
    sanitizedRules,
    SUBAGENT_ROUTES_INSTRUCTIONS_MAX_BYTES - fixedBytes,
  );
  return [openTag, header, rulesText, closeTag].join("\n");
}
