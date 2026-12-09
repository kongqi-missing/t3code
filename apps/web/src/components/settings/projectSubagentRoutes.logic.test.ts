import { ProviderInstanceId, type SubagentRoute } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import {
  buildSubagentRouteFromDraft,
  createSubagentRouteDraft,
  removeSubagentRoute,
  toggleSubagentRoute,
  upsertSubagentRoute,
  validateSubagentRouteDraft,
} from "./projectSubagentRoutes.logic";

const existingRoute: SubagentRoute = {
  id: "route-review",
  name: "Code Review",
  description: "Review diffs and tests",
  providerInstanceId: ProviderInstanceId.make("codex"),
  model: "gpt-5.4",
  options: [{ id: "reasoningEffort", value: "high" }],
  enabled: true,
};

describe("projectSubagentRoutes.logic", () => {
  it("validates required fields and case-insensitive unique route names", () => {
    const empty = createSubagentRouteDraft();
    expect(validateSubagentRouteDraft(empty, [existingRoute], null)).toEqual({
      field: "name",
      kind: "required",
    });
    expect(
      validateSubagentRouteDraft(
        { ...empty, name: " code review ", description: "Duplicate" },
        [existingRoute],
        null,
      ),
    ).toEqual({
      field: "name",
      kind: "duplicate",
    });
    expect(
      validateSubagentRouteDraft(
        { ...empty, name: "Code Review", description: "Updated description" },
        [existingRoute],
        existingRoute.id,
      ),
    ).toBeNull();
    expect(
      validateSubagentRouteDraft(
        { ...empty, name: "UI <React>", description: "Build UI" },
        [],
        null,
      ),
    ).toEqual({
      field: "name",
      kind: "invalid_chars",
    });
    expect(
      validateSubagentRouteDraft({ ...empty, name: "Research", description: "   " }, [], null),
    ).toEqual({
      field: "description",
      kind: "required",
    });
  });

  it("clears model and options when provider is left to primary agent", () => {
    const built = buildSubagentRouteFromDraft(
      {
        name: "  Auto Route  ",
        description: "  Let primary pick provider and model  ",
        providerInstanceId: null,
        model: "gpt-5.4",
        options: [{ id: "reasoningEffort", value: "high" }],
        enabled: true,
      },
      "route-auto",
    );
    expect(built).toEqual({
      id: "route-auto",
      name: "Auto Route",
      description: "Let primary pick provider and model",
      providerInstanceId: null,
      model: null,
      enabled: true,
    });
  });

  it("upserts, toggles, and removes routes without mutating existing arrays", () => {
    const added = upsertSubagentRoute([existingRoute], {
      id: "route-ui",
      name: "Frontend",
      description: "UI changes",
      providerInstanceId: null,
      model: null,
      enabled: true,
    });
    expect(added).toHaveLength(2);
    const toggled = toggleSubagentRoute(added, "route-ui", false);
    expect(toggled.find((route) => route.id === "route-ui")?.enabled).toBe(false);
    const removed = removeSubagentRoute(toggled, existingRoute.id);
    expect(removed.map((route) => route.id)).toEqual(["route-ui"]);
  });
});
