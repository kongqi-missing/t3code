import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as SqlClient from "effect/sql/SqlClient";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";

import * as SqlitePersistence from "../persistence/Sqlite.ts";
import * as KeepAwake from "./KeepAwake.ts";

describe("KeepAwake.holdForPolicy", () => {
  it.effect("keeps one hold across a gap shorter than the grace and releases after it", () =>
    Effect.gen(function* () {
      const policy = yield* Queue.unbounded<KeepAwake.KeepAwakePolicy>();
      const active = yield* Queue.unbounded<boolean>();
      const transitions = yield* Queue.unbounded<"held" | "released">();
      const hold = Effect.acquireRelease(Queue.offer(transitions, "held"), () =>
        Queue.offer(transitions, "released"),
      ).pipe(Effect.andThen(Effect.never), Effect.scoped);
      yield* KeepAwake.holdForPolicy(
        Stream.fromQueue(policy),
        Stream.fromQueue(active),
        hold,
        "60 seconds",
      ).pipe(Effect.forkScoped);

      yield* Queue.offer(policy, { whileRunning: false, whileAgentsWork: true });
      yield* Queue.offer(active, true);
      expect(yield* Queue.take(transitions)).toBe("held");

      yield* Queue.offer(active, false);
      yield* TestClock.adjust("30 seconds");
      yield* Queue.offer(active, true);
      yield* TestClock.adjust("120 seconds");
      expect(yield* Queue.size(transitions)).toBe(0);

      yield* Queue.offer(active, false);
      yield* TestClock.adjust("120 seconds");
      expect(yield* Queue.take(transitions)).toBe("released");
      expect(yield* Queue.size(transitions)).toBe(0);
    }),
  );

  it.effect("holds immediately while running and releases immediately when turned off", () =>
    Effect.gen(function* () {
      const policy = yield* Queue.unbounded<KeepAwake.KeepAwakePolicy>();
      const active = yield* Queue.unbounded<boolean>();
      const transitions = yield* Queue.unbounded<"held" | "released">();
      const hold = Effect.acquireRelease(Queue.offer(transitions, "held"), () =>
        Queue.offer(transitions, "released"),
      ).pipe(Effect.andThen(Effect.never), Effect.scoped);
      yield* KeepAwake.holdForPolicy(
        Stream.fromQueue(policy),
        Stream.fromQueue(active),
        hold,
        "60 seconds",
      ).pipe(Effect.forkScoped);

      yield* Queue.offer(policy, { whileRunning: true, whileAgentsWork: false });
      expect(yield* Queue.take(transitions)).toBe("held");

      yield* Queue.offer(policy, { whileRunning: false, whileAgentsWork: false });
      expect(yield* Queue.take(transitions)).toBe("released");
      expect(yield* Queue.size(transitions)).toBe(0);
    }),
  );

  it.effect("releases immediately when while-agents-work is disabled during an active run", () =>
    Effect.gen(function* () {
      const policy = yield* Queue.unbounded<KeepAwake.KeepAwakePolicy>();
      const active = yield* Queue.unbounded<boolean>();
      const transitions = yield* Queue.unbounded<"held" | "released">();
      const hold = Effect.acquireRelease(Queue.offer(transitions, "held"), () =>
        Queue.offer(transitions, "released"),
      ).pipe(Effect.andThen(Effect.never), Effect.scoped);
      yield* KeepAwake.holdForPolicy(
        Stream.fromQueue(policy),
        Stream.fromQueue(active),
        hold,
        "60 seconds",
      ).pipe(Effect.forkScoped);

      yield* Queue.offer(policy, { whileRunning: false, whileAgentsWork: true });
      yield* Queue.offer(active, true);
      expect(yield* Queue.take(transitions)).toBe("held");

      yield* Queue.offer(policy, { whileRunning: false, whileAgentsWork: false });
      expect(yield* Queue.take(transitions)).toBe("released");
      expect(yield* Queue.size(transitions)).toBe(0);
    }),
  );

  it.effect("keeps one hold when while-running takes over from an active agent run", () =>
    Effect.gen(function* () {
      const policy = yield* Queue.unbounded<KeepAwake.KeepAwakePolicy>();
      const active = yield* Queue.unbounded<boolean>();
      const transitions = yield* Queue.unbounded<"held" | "released">();
      const hold = Effect.acquireRelease(Queue.offer(transitions, "held"), () =>
        Queue.offer(transitions, "released"),
      ).pipe(Effect.andThen(Effect.never), Effect.scoped);
      yield* KeepAwake.holdForPolicy(
        Stream.fromQueue(policy),
        Stream.fromQueue(active),
        hold,
        "60 seconds",
      ).pipe(Effect.forkScoped);

      yield* Queue.offer(policy, { whileRunning: false, whileAgentsWork: true });
      yield* Queue.offer(active, true);
      expect(yield* Queue.take(transitions)).toBe("held");

      yield* Queue.offer(policy, { whileRunning: true, whileAgentsWork: true });
      yield* Queue.offer(active, false);
      yield* TestClock.adjust("120 seconds");
      expect(yield* Queue.size(transitions)).toBe(0);

      yield* Queue.offer(policy, { whileRunning: false, whileAgentsWork: true });
      expect(yield* Queue.take(transitions)).toBe("released");
      expect(yield* Queue.size(transitions)).toBe(0);
    }),
  );
});

it.effect(
  "pull request watches keep the machine awake only while checks run on a live thread",
  () =>
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const at = "2026-09-01T00:00:00.000Z";
      const insertThread = (
        id: string,
        watch: object | undefined,
        options: { source?: string; archived?: boolean; deleted?: boolean } = {},
      ) =>
        sql`
          INSERT INTO orchestration_v2_projection_threads (
            thread_id, project_id, title, default_provider, runtime_mode, interaction_mode,
            created_at, updated_at, archived_at, deleted_at, payload_json
          ) VALUES (
            ${id}, 'project-1', ${id}, 'codex', 'full-access', 'default', ${at}, ${at},
            ${options.archived ? at : null}, ${options.deleted ? at : null},
            ${JSON.stringify({
              pullRequests: [
                {
                  host: "github.com",
                  repository: "acme/web",
                  number: 7,
                  source: options.source ?? "manual",
                  ...(watch === undefined ? {} : { watch }),
                },
              ],
            })}
          )
        `;

      yield* insertThread("unwatched", undefined);
      yield* insertThread("waiting-on-review", { checksPending: false });
      yield* insertThread("archived", { checksPending: true }, { archived: true });
      yield* insertThread("deleted", { checksPending: true }, { deleted: true });
      yield* insertThread("dismissed", { checksPending: true }, { source: "stack-dismissed" });
      yield* sql`INSERT INTO orchestration_v2_projection_threads (
        thread_id, project_id, title, default_provider, runtime_mode, interaction_mode,
        created_at, updated_at, payload_json
      ) VALUES ('not-json', 'project-1', 'not-json', 'codex', 'full-access', 'default',
        ${at}, ${at}, 'not json')`;
      expect(yield* KeepAwake.hasActiveWork).toBe(false);

      yield* insertThread("checks-unread", {});
      expect(yield* KeepAwake.hasActiveWork).toBe(true);
      yield* sql`DELETE FROM orchestration_v2_projection_threads WHERE thread_id = 'checks-unread'`;

      yield* insertThread("checks-running", { checksPending: true });
      expect(yield* KeepAwake.hasActiveWork).toBe(true);
    }).pipe(Effect.provide(SqlitePersistence.layerMemory)),
);
