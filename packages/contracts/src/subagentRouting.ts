import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

import { TrimmedNonEmptyString, TrimmedString } from "./baseSchemas.ts";
import { ProviderOptionSelections } from "./model.ts";
import { ProviderInstanceId } from "./providerInstance.ts";

export const SUBAGENT_ROUTE_NAME_MAX_LENGTH = 64;
export const SUBAGENT_ROUTE_DESCRIPTION_MAX_LENGTH = 500;
export const SUBAGENT_ROUTES_MAX_COUNT = 32;
export const SUBAGENT_ROUTING_RULES_MAX_LENGTH = 2_000;

export const SubagentRoutingRules = TrimmedString.check(
  Schema.isMaxLength(SUBAGENT_ROUTING_RULES_MAX_LENGTH),
);
export type SubagentRoutingRules = typeof SubagentRoutingRules.Type;

export function normalizeSubagentRoutingRules(rules: string | undefined): string | undefined {
  if (rules === undefined) return undefined;
  const trimmed = rules.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

// Disallow characters that would be stripped when rendering route names inside <subagent_routes>.
const SUBAGENT_ROUTE_NAME_DISALLOWED_CHARS = /[\u0000-\u001F\u007F\u2028\u2029<>`]/;

export function hasDisallowedSubagentRouteNameChars(name: string): boolean {
  return SUBAGENT_ROUTE_NAME_DISALLOWED_CHARS.test(name);
}

export function normalizeSubagentRouteName(name: string): string {
  return name.trim().toLowerCase();
}

export const SubagentRoute = Schema.Struct({
  id: TrimmedNonEmptyString.check(Schema.isMaxLength(128)),
  name: TrimmedNonEmptyString.check(Schema.isMaxLength(SUBAGENT_ROUTE_NAME_MAX_LENGTH)).check(
    Schema.makeFilter((name) =>
      hasDisallowedSubagentRouteNameChars(name)
        ? "Route name cannot contain <, >, `, or control characters."
        : true,
    ),
  ),
  description: TrimmedNonEmptyString.check(
    Schema.isMaxLength(SUBAGENT_ROUTE_DESCRIPTION_MAX_LENGTH),
  ),
  /** Null lets the primary agent choose the provider. */
  providerInstanceId: Schema.NullOr(ProviderInstanceId).pipe(
    Schema.withDecodingDefault(Effect.succeed(null)),
  ),
  /** Null lets the primary agent choose the model. Must be null when providerInstanceId is null. */
  model: Schema.NullOr(TrimmedNonEmptyString.check(Schema.isMaxLength(256))).pipe(
    Schema.withDecodingDefault(Effect.succeed(null)),
  ),
  options: Schema.optionalKey(ProviderOptionSelections),
  enabled: Schema.Boolean.pipe(Schema.withDecodingDefault(Effect.succeed(true))),
}).check(
  Schema.makeFilter((route) =>
    route.providerInstanceId === null && route.model !== null
      ? "A subagent route cannot pin a model without pinning a provider."
      : true,
  ),
);
export type SubagentRoute = typeof SubagentRoute.Type;

export const SubagentRoutes = Schema.Array(SubagentRoute)
  .check(Schema.isMaxLength(SUBAGENT_ROUTES_MAX_COUNT))
  .check(
    Schema.makeFilter((routes) => {
      const seenIds = new Set<string>();
      const seenNames = new Set<string>();
      for (const route of routes) {
        if (seenIds.has(route.id)) {
          return `Duplicate subagent route id "${route.id}".`;
        }
        seenIds.add(route.id);
        const normalized = normalizeSubagentRouteName(route.name);
        if (seenNames.has(normalized)) {
          return `Duplicate subagent route name "${route.name}".`;
        }
        seenNames.add(normalized);
      }
      return true;
    }),
  );
export type SubagentRoutes = typeof SubagentRoutes.Type;

export function listEnabledSubagentRoutes(
  routes: ReadonlyArray<SubagentRoute>,
): ReadonlyArray<SubagentRoute> {
  return routes.filter((route) => route.enabled);
}

export function findEnabledSubagentRoute(
  routes: ReadonlyArray<SubagentRoute>,
  routeName: string,
): SubagentRoute | undefined {
  const normalized = normalizeSubagentRouteName(routeName);
  if (normalized.length === 0) return undefined;
  return routes.find(
    (route) => route.enabled && normalizeSubagentRouteName(route.name) === normalized,
  );
}
