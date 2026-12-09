import { SUBAGENT_ROUTES_MAX_COUNT, type SubagentRoute } from "@t3tools/contracts";
import { T, useGT } from "gt-react";
import { PlusIcon, RouteIcon, SettingsIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { providerInstanceEntriesFor } from "../../providerInstances";
import { useEnvironmentProviders, useEnvironments } from "../../state/environments";
import { EMPTY_SERVER_PROVIDERS } from "../../state/server";
import { Button } from "../ui/button";
import { Switch } from "../ui/switch";
import { ProjectSubagentRouteDialog } from "./ProjectSubagentRouteDialog";
import {
  removeSubagentRoute,
  toggleSubagentRoute,
  upsertSubagentRoute,
} from "./projectSubagentRoutes.logic";
import { SettingsRow, SettingsSection } from "./settingsLayout";
import { useSettingsScope } from "./SettingsScopeContext";
import {
  useScopedSettings,
  useScopedSettingsMixed,
  useScopedSettingsWriteAllowed,
  useUpdateScopedSettings,
} from "./useScopedSettings";

export function ProjectSubagentRoutesSettings() {
  const gt = useGT();
  const { scope, target, connectedEnvironments } = useSettingsScope();
  const settings = useScopedSettings();
  const updateSettings = useUpdateScopedSettings();
  const canWriteSettings = useScopedSettingsWriteAllowed();
  const mixed = useScopedSettingsMixed(["subagentRoutes"]);
  const { environments } = useEnvironments();
  const providersByEnvironment = useEnvironmentProviders();
  const representative = target
    ? environments.find((environment) => environment.environmentId === target.environmentId)
    : undefined;
  const providers =
    (representative?.serverConfig
      ? providersByEnvironment.get(representative.environmentId)
      : undefined) ?? EMPTY_SERVER_PROVIDERS;
  const entries = providerInstanceEntriesFor(providers, settings, target?.projectId ?? null);

  const routes = settings.subagentRoutes ?? [];
  const isProjectScope = scope.kind === "project" || scope.kind === "checkout";
  const unavailable = connectedEnvironments.length === 0;
  const disabled = unavailable || !canWriteSettings;
  const [dialogState, setDialogState] = useState<{
    readonly open: boolean;
    readonly editingRoute: SubagentRoute | null;
  }>({ open: false, editingRoute: null });

  const saveRoutes = (nextRoutes: ReadonlyArray<SubagentRoute>) => {
    updateSettings({ subagentRoutes: [...nextRoutes] });
  };

  const formatTargetSummary = (route: SubagentRoute): string => {
    if (route.providerInstanceId === null) {
      return gt`Primary agent decides`;
    }
    const entry = entries.find((candidate) => candidate.instanceId === route.providerInstanceId);
    const providerLabel = entry?.displayName ?? route.providerInstanceId;
    if (route.model === null) {
      return gt`${{ provider: providerLabel }} · Primary decides model`;
    }
    const modelLabel =
      entry?.models.find((model) => model.slug === route.model)?.name ?? route.model;
    return `${providerLabel} · ${modelLabel}`;
  };

  return (
    <>
      <SettingsSection id="project-subagent-routes" title={gt`Subagent routing`}>
        <SettingsRow
          serverScoped
          settingKeys={["subagentRoutes"]}
          mixed={mixed}
          title={gt`Subagent routes`}
          description={
            isProjectScope
              ? gt`Rules for this project that help the primary agent pick which provider and model to delegate subtasks to.`
              : gt`Default subagent routing rules across projects. Individual projects can override them.`
          }
          control={
            <Button
              size="xs"
              variant="outline"
              type="button"
              disabled={disabled || routes.length >= SUBAGENT_ROUTES_MAX_COUNT}
              onClick={() => setDialogState({ open: true, editingRoute: null })}
            >
              <PlusIcon />
              <T context="subagent routing">Add route</T>
            </Button>
          }
        />

        {routes.length === 0 ? (
          <p className="px-3 py-2 text-base text-muted-foreground sm:px-4 sm:text-sm">
            <T>
              No subagent routes configured. Add a route so the primary agent can dispatch subtasks
              by description.
            </T>
          </p>
        ) : (
          routes.map((route) => (
            <SettingsRow
              key={route.id}
              className="group py-2"
              title={
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <RouteIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 truncate">{route.name}</span>
                  <span className="shrink-0 rounded-sm border border-border/60 px-1.5 py-px text-2xs font-normal text-muted-foreground">
                    {formatTargetSummary(route)}
                  </span>
                  {!route.enabled ? (
                    <span className="shrink-0 rounded-sm border border-border/60 px-1.5 py-px text-2xs font-normal text-muted-foreground">
                      <T>disabled</T>
                    </span>
                  ) : null}
                </span>
              }
              description={route.description}
              control={
                <div className="flex shrink-0 items-center gap-1.5">
                  <Switch
                    checked={route.enabled}
                    disabled={disabled}
                    aria-label={gt`Toggle route ${{ name: route.name }}`}
                    onCheckedChange={(checked) =>
                      saveRoutes(toggleSubagentRoute(routes, route.id, Boolean(checked)))
                    }
                  />
                  <Button
                    size="icon-xs"
                    variant="ghost-muted"
                    type="button"
                    aria-label={gt`Edit route ${{ name: route.name }}`}
                    disabled={disabled}
                    onClick={() => setDialogState({ open: true, editingRoute: route })}
                  >
                    <SettingsIcon className="size-3.5" />
                  </Button>
                  <Button
                    size="icon-xs"
                    variant="ghost-muted"
                    type="button"
                    aria-label={gt`Delete route ${{ name: route.name }}`}
                    disabled={disabled}
                    onClick={() => saveRoutes(removeSubagentRoute(routes, route.id))}
                  >
                    <Trash2Icon className="size-3.5" />
                  </Button>
                </div>
              }
            />
          ))
        )}
      </SettingsSection>

      <ProjectSubagentRouteDialog
        open={dialogState.open}
        editingRoute={dialogState.editingRoute}
        existingRoutes={routes}
        entries={entries}
        providers={providers}
        settings={settings}
        disabled={disabled}
        onOpenChange={(open) => {
          if (!open) setDialogState({ open: false, editingRoute: null });
        }}
        onSave={(nextRoute) => saveRoutes(upsertSubagentRoute(routes, nextRoute))}
        onDelete={(route) => saveRoutes(removeSubagentRoute(routes, route.id))}
      />
    </>
  );
}
