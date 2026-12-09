import {
  hasDisallowedSubagentRouteNameChars,
  normalizeSubagentRouteName,
  SUBAGENT_ROUTE_DESCRIPTION_MAX_LENGTH,
  SUBAGENT_ROUTE_NAME_MAX_LENGTH,
  SUBAGENT_ROUTES_MAX_COUNT,
  type ProviderInstanceId,
  type ProviderOptionSelection,
  type SubagentRoute,
} from "@t3tools/contracts";

import { randomUUID } from "../../lib/utils";

export const SUBAGENT_ROUTE_AUTO_VALUE = "__primary_decides__";

export interface SubagentRouteDraft {
  readonly name: string;
  readonly description: string;
  readonly providerInstanceId: ProviderInstanceId | null;
  readonly model: string | null;
  readonly options: ReadonlyArray<ProviderOptionSelection>;
  readonly enabled: boolean;
}

export type SubagentRouteValidationProblem =
  | {
      readonly field: "name";
      readonly kind: "required" | "too_long" | "invalid_chars" | "duplicate";
    }
  | { readonly field: "description"; readonly kind: "required" | "too_long" }
  | { readonly field: "routes"; readonly kind: "limit_reached" };

export function createSubagentRouteDraft(route?: SubagentRoute): SubagentRouteDraft {
  if (route === undefined) {
    return {
      name: "",
      description: "",
      providerInstanceId: null,
      model: null,
      options: [],
      enabled: true,
    };
  }
  return {
    name: route.name,
    description: route.description,
    providerInstanceId: route.providerInstanceId,
    model: route.providerInstanceId === null ? null : route.model,
    options:
      route.providerInstanceId === null || route.model === null ? [] : [...(route.options ?? [])],
    enabled: route.enabled,
  };
}

export function validateSubagentRouteDraft(
  draft: SubagentRouteDraft,
  existingRoutes: ReadonlyArray<SubagentRoute>,
  editingRouteId: string | null,
): SubagentRouteValidationProblem | null {
  if (editingRouteId === null && existingRoutes.length >= SUBAGENT_ROUTES_MAX_COUNT) {
    return { field: "routes", kind: "limit_reached" };
  }
  const trimmedName = draft.name.trim();
  if (trimmedName.length === 0) {
    return { field: "name", kind: "required" };
  }
  if (trimmedName.length > SUBAGENT_ROUTE_NAME_MAX_LENGTH) {
    return { field: "name", kind: "too_long" };
  }
  if (hasDisallowedSubagentRouteNameChars(trimmedName)) {
    return { field: "name", kind: "invalid_chars" };
  }
  const normalizedName = normalizeSubagentRouteName(trimmedName);
  const duplicate = existingRoutes.some(
    (route) =>
      route.id !== editingRouteId && normalizeSubagentRouteName(route.name) === normalizedName,
  );
  if (duplicate) {
    return { field: "name", kind: "duplicate" };
  }
  const trimmedDescription = draft.description.trim();
  if (trimmedDescription.length === 0) {
    return { field: "description", kind: "required" };
  }
  if (trimmedDescription.length > SUBAGENT_ROUTE_DESCRIPTION_MAX_LENGTH) {
    return { field: "description", kind: "too_long" };
  }
  return null;
}

export function createSubagentRouteId(name: string, existingIds: ReadonlySet<string>): string {
  const slug =
    name
      .trim()
      .toLowerCase()
      .replaceAll(/[^a-z0-9\u4e00-\u9fff_-]+/g, "-")
      .replaceAll(/^-+|-+$/g, "")
      .slice(0, 32) || "route";
  const randomPart = randomUUID().slice(0, 8);
  let candidate = `${slug}-${randomPart}`;
  let suffix = 1;
  while (existingIds.has(candidate)) {
    candidate = `${slug}-${randomPart}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export function buildSubagentRouteFromDraft(draft: SubagentRouteDraft, id: string): SubagentRoute {
  const providerInstanceId = draft.providerInstanceId;
  const model = providerInstanceId === null ? null : draft.model?.trim() || null;
  const options =
    providerInstanceId !== null && model !== null && draft.options.length > 0
      ? [...draft.options]
      : undefined;
  return {
    id,
    name: draft.name.trim(),
    description: draft.description.trim(),
    providerInstanceId,
    model,
    ...(options === undefined ? {} : { options }),
    enabled: draft.enabled,
  };
}

export function upsertSubagentRoute(
  routes: ReadonlyArray<SubagentRoute>,
  nextRoute: SubagentRoute,
): ReadonlyArray<SubagentRoute> {
  const index = routes.findIndex((route) => route.id === nextRoute.id);
  if (index === -1) return [...routes, nextRoute];
  return routes.map((route, currentIndex) => (currentIndex === index ? nextRoute : route));
}

export function toggleSubagentRoute(
  routes: ReadonlyArray<SubagentRoute>,
  id: string,
  enabled: boolean,
): ReadonlyArray<SubagentRoute> {
  return routes.map((route) => (route.id === id ? { ...route, enabled } : route));
}

export function removeSubagentRoute(
  routes: ReadonlyArray<SubagentRoute>,
  id: string,
): ReadonlyArray<SubagentRoute> {
  return routes.filter((route) => route.id !== id);
}
