import {
  ProviderInstanceId,
  SUBAGENT_ROUTE_DESCRIPTION_MAX_LENGTH,
  SUBAGENT_ROUTE_NAME_MAX_LENGTH,
  SUBAGENT_ROUTES_MAX_COUNT,
  type ServerProvider,
  type SubagentRoute,
  type UnifiedSettings,
} from "@t3tools/contracts";
import { T, useGT } from "gt-react";
import { Trash2Icon } from "lucide-react";
import { useId, useState } from "react";

import { getCustomModelOptionsByInstance } from "../../modelSelection";
import type { ProviderInstanceEntry } from "../../providerInstances";
import { TraitsPicker } from "../chat/TraitsPicker";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Textarea } from "../ui/textarea";
import {
  buildSubagentRouteFromDraft,
  createSubagentRouteDraft,
  createSubagentRouteId,
  SUBAGENT_ROUTE_AUTO_VALUE,
  validateSubagentRouteDraft,
  type SubagentRouteDraft,
  type SubagentRouteValidationProblem,
} from "./projectSubagentRoutes.logic";
import { SETTINGS_PICKER_TRIGGER_CLASSNAME } from "./settingsLayout";

function problemMessage(
  problem: SubagentRouteValidationProblem | null,
  gt: ReturnType<typeof useGT>,
): string | null {
  if (problem === null) return null;
  if (problem.field === "routes") {
    return gt`At most ${{ max: SUBAGENT_ROUTES_MAX_COUNT }} routes can be configured.`;
  }
  if (problem.field === "name") {
    switch (problem.kind) {
      case "required":
        return gt`Enter a route name.`;
      case "too_long":
        return gt`Route name must be at most ${{ max: SUBAGENT_ROUTE_NAME_MAX_LENGTH }} characters.`;
      case "invalid_chars":
        return gt`Route name cannot contain <, >, \`, or control characters.`;
      case "duplicate":
        return gt`A route with this name already exists.`;
    }
  }
  switch (problem.kind) {
    case "required":
      return gt`Enter a route description so the primary agent knows when to select it.`;
    case "too_long":
      return gt`Route description must be at most ${{ max: SUBAGENT_ROUTE_DESCRIPTION_MAX_LENGTH }} characters.`;
  }
}

function SubagentRouteDialogForm({
  editingRoute,
  existingRoutes,
  entries,
  providers,
  settings,
  disabled,
  onSave,
  onDelete,
  onClose,
}: {
  readonly editingRoute: SubagentRoute | null;
  readonly existingRoutes: ReadonlyArray<SubagentRoute>;
  readonly entries: ReadonlyArray<ProviderInstanceEntry>;
  readonly providers: ReadonlyArray<ServerProvider>;
  readonly settings: UnifiedSettings;
  readonly disabled: boolean;
  readonly onSave: (route: SubagentRoute) => void;
  readonly onDelete: ((route: SubagentRoute) => void) | undefined;
  readonly onClose: () => void;
}) {
  const gt = useGT();
  const formId = useId();
  const nameId = useId();
  const descriptionId = useId();
  const providerId = useId();
  const modelId = useId();
  const [draft, setDraft] = useState<SubagentRouteDraft>(() =>
    createSubagentRouteDraft(editingRoute ?? undefined),
  );
  const [attempted, setAttempted] = useState(false);

  const problem = attempted
    ? validateSubagentRouteDraft(draft, existingRoutes, editingRoute?.id ?? null)
    : null;
  const errorMessage = problemMessage(problem, gt);

  const selectedEntry =
    draft.providerInstanceId === null
      ? undefined
      : entries.find((entry) => entry.instanceId === draft.providerInstanceId);
  const selectableEntries = entries.filter(
    (entry) => entry.enabled || entry.instanceId === draft.providerInstanceId,
  );
  const providerChoices = [
    ...selectableEntries.map((entry) => ({
      instanceId: entry.instanceId,
      label: entry.displayName,
    })),
    ...(draft.providerInstanceId !== null && selectedEntry === undefined
      ? [{ instanceId: draft.providerInstanceId, label: draft.providerInstanceId }]
      : []),
  ];

  const modelOptionsByInstance = getCustomModelOptionsByInstance(
    settings,
    providers,
    draft.providerInstanceId ?? undefined,
    draft.model ?? undefined,
  );
  const availableModels =
    draft.providerInstanceId === null
      ? []
      : (modelOptionsByInstance.get(draft.providerInstanceId) ?? []);
  const modelChoices = [
    ...availableModels.map((model) => ({
      slug: model.slug,
      label: model.name,
    })),
    ...(draft.model !== null && !availableModels.some((model) => model.slug === draft.model)
      ? [{ slug: draft.model, label: draft.model }]
      : []),
  ];

  const selectedProviderLabel =
    draft.providerInstanceId === null
      ? gt`Let primary agent decide`
      : (providerChoices.find((choice) => choice.instanceId === draft.providerInstanceId)?.label ??
        draft.providerInstanceId);
  const selectedModelLabel =
    draft.model === null
      ? gt`Let primary agent decide`
      : (modelChoices.find((choice) => choice.slug === draft.model)?.label ?? draft.model);

  const submit = () => {
    setAttempted(true);
    if (validateSubagentRouteDraft(draft, existingRoutes, editingRoute?.id ?? null) !== null) {
      return;
    }
    const id =
      editingRoute?.id ??
      createSubagentRouteId(draft.name, new Set(existingRoutes.map((route) => route.id)));
    onSave(buildSubagentRouteFromDraft(draft, id));
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {editingRoute === null ? <T>Add subagent route</T> : <T>Edit subagent route</T>}
        </DialogTitle>
        <DialogDescription>
          <T>
            Describe when the primary agent should pick this route. Provider and model can be pinned
            or left for the primary agent to decide.
          </T>
        </DialogDescription>
      </DialogHeader>
      <DialogPanel>
        <form
          id={formId}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor={nameId}>
              <T>Route name</T>
            </Label>
            <Input
              id={nameId}
              size="sm"
              autoFocus
              disabled={disabled}
              maxLength={SUBAGENT_ROUTE_NAME_MAX_LENGTH}
              placeholder={gt`e.g. code-review, frontend, deep-research`}
              aria-invalid={problem?.field === "name" || undefined}
              value={draft.name}
              onChange={(event) =>
                setDraft((current) => ({ ...current, name: event.target.value }))
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={descriptionId}>
              <T>Route description</T>
            </Label>
            <Textarea
              id={descriptionId}
              size="sm"
              rows={3}
              disabled={disabled}
              maxLength={SUBAGENT_ROUTE_DESCRIPTION_MAX_LENGTH}
              placeholder={gt`When should the primary agent select this route?`}
              aria-invalid={problem?.field === "description" || undefined}
              value={draft.description}
              onChange={(event) =>
                setDraft((current) => ({ ...current, description: event.target.value }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={providerId}>
                <T>Agent provider</T>
              </Label>
              <Select
                value={draft.providerInstanceId ?? SUBAGENT_ROUTE_AUTO_VALUE}
                disabled={disabled}
                onValueChange={(value) => {
                  if (value === null) return;
                  const nextProvider =
                    value === SUBAGENT_ROUTE_AUTO_VALUE ? null : ProviderInstanceId.make(value);
                  setDraft((current) => ({
                    ...current,
                    providerInstanceId: nextProvider,
                    model: null,
                    options: [],
                  }));
                }}
              >
                <SelectTrigger id={providerId} size="sm" aria-label={gt`Agent provider`}>
                  <SelectValue>{selectedProviderLabel}</SelectValue>
                </SelectTrigger>
                <SelectPopup align="start" alignItemWithTrigger={false}>
                  <SelectItem hideIndicator value={SUBAGENT_ROUTE_AUTO_VALUE}>
                    <T>Let primary agent decide</T>
                  </SelectItem>
                  {providerChoices.map((choice) => (
                    <SelectItem hideIndicator key={choice.instanceId} value={choice.instanceId}>
                      {choice.label}
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={modelId}>
                <T>Model</T>
              </Label>
              <Select
                value={draft.model ?? SUBAGENT_ROUTE_AUTO_VALUE}
                disabled={disabled || draft.providerInstanceId === null}
                onValueChange={(value) => {
                  if (value === null) return;
                  const nextModel = value === SUBAGENT_ROUTE_AUTO_VALUE ? null : value;
                  setDraft((current) => ({
                    ...current,
                    model: nextModel,
                    options: nextModel === current.model ? current.options : [],
                  }));
                }}
              >
                <SelectTrigger id={modelId} size="sm" aria-label={gt`Model`}>
                  <SelectValue>{selectedModelLabel}</SelectValue>
                </SelectTrigger>
                <SelectPopup align="start" alignItemWithTrigger={false}>
                  <SelectItem hideIndicator value={SUBAGENT_ROUTE_AUTO_VALUE}>
                    <T>Let primary agent decide</T>
                  </SelectItem>
                  {modelChoices.map((choice) => (
                    <SelectItem hideIndicator key={choice.slug} value={choice.slug}>
                      {choice.label}
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
              {draft.providerInstanceId === null ? (
                <p className="text-xs text-muted-foreground">
                  <T>Select a provider first to pin a specific model.</T>
                </p>
              ) : null}
            </div>
          </div>

          {draft.providerInstanceId !== null &&
          draft.model !== null &&
          selectedEntry &&
          (selectedEntry.models.find((candidate) => candidate.slug === draft.model)?.capabilities
            ?.optionDescriptors?.length ?? 0) > 0 ? (
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-muted-foreground">
                <T>Model options</T>
              </span>
              <TraitsPicker
                provider={selectedEntry.driverKind}
                models={selectedEntry.models}
                model={draft.model}
                modelOptions={draft.options}
                allowPromptInjectedEffort={false}
                triggerClassName={SETTINGS_PICKER_TRIGGER_CLASSNAME}
                onModelOptionsChange={(options) => {
                  if (disabled) return;
                  setDraft((current) => ({ ...current, options: options ?? [] }));
                }}
              />
            </div>
          ) : null}

          {errorMessage ? (
            <p role="alert" className="text-xs text-destructive">
              {errorMessage}
            </p>
          ) : null}
        </form>
      </DialogPanel>
      <DialogFooter>
        {editingRoute !== null && onDelete !== undefined ? (
          <Button
            type="button"
            size="sm"
            variant="destructive-outline"
            disabled={disabled}
            onClick={() => {
              onDelete(editingRoute);
              onClose();
            }}
          >
            <Trash2Icon />
            <T>Delete</T>
          </Button>
        ) : null}
        <div className="flex flex-1 justify-end gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={onClose}>
            <T>Cancel</T>
          </Button>
          <Button type="submit" form={formId} size="sm" disabled={disabled}>
            {editingRoute === null ? <T context="subagent routing">Add route</T> : <T>Save</T>}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}

export function ProjectSubagentRouteDialog({
  open,
  editingRoute,
  existingRoutes,
  entries,
  providers,
  settings,
  disabled,
  onOpenChange,
  onSave,
  onDelete,
}: {
  readonly open: boolean;
  readonly editingRoute: SubagentRoute | null;
  readonly existingRoutes: ReadonlyArray<SubagentRoute>;
  readonly entries: ReadonlyArray<ProviderInstanceEntry>;
  readonly providers: ReadonlyArray<ServerProvider>;
  readonly settings: UnifiedSettings;
  readonly disabled: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onSave: (route: SubagentRoute) => void;
  readonly onDelete?: (route: SubagentRoute) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-xl">
        {open ? (
          <SubagentRouteDialogForm
            key={editingRoute?.id ?? "new"}
            editingRoute={editingRoute}
            existingRoutes={existingRoutes}
            entries={entries}
            providers={providers}
            settings={settings}
            disabled={disabled}
            onSave={onSave}
            onDelete={onDelete}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogPopup>
    </Dialog>
  );
}
