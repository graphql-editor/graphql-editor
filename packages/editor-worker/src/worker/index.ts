import { ParserTree } from "graphql-js-tree";
import { ContextToken, IPosition } from "graphql-language-service";
import type { WorkerEvents } from "@/worker/validation.worker";
const ValidationWorker = new Worker(
  new URL("./validation.worker.js", import.meta.url)
);
console.debug("[graphql-editor-worker] validation worker constructed");

type WorkerReply = {
  event: keyof WorkerEvents;
  id?: string;
  data?: unknown;
  error?: string;
};

const resolvers = new Map<
  string,
  {
    resolve: (value: unknown) => void;
    reject: (reason: string) => void;
  }
>();

ValidationWorker.addEventListener(
  "message",
  (message: MessageEvent<WorkerReply>) => {
    const reply = message.data;
    if (!reply || typeof reply.id !== "string") {
      return;
    }
    const resolver = resolvers.get(reply.id);
    if (!resolver) {
      return;
    }
    resolvers.delete(reply.id);
    if (reply.error !== undefined) {
      resolver.reject(reply.error);
    } else {
      resolver.resolve(reply.data);
    }
  }
);

// A worker that fails to load or crashes must never leave in-flight requests
// pending forever — that failure mode is silent on the page console.
ValidationWorker.addEventListener("error", (event: ErrorEvent) => {
  console.error(
    "[graphql-editor-worker] validation worker failed:",
    event.message || event
  );
  resolvers.forEach(({ reject }) =>
    reject("[graphql-editor-worker] validation worker failed")
  );
  resolvers.clear();
});
ValidationWorker.addEventListener("messageerror", (event: MessageEvent) => {
  console.error(
    "[graphql-editor-worker] validation worker sent an unparseable message",
    event
  );
});

const send = <T extends keyof WorkerEvents>(
  key: T,
  data: WorkerEvents[T]["args"]
): Promise<WorkerEvents[T]["returned"]> => {
  return new Promise((resolve, reject) => {
    const id = Math.random().toString(8);
    resolvers.set(id, {
      resolve: resolve as (value: unknown) => void,
      reject,
    });
    ValidationWorker.postMessage({ ...data, event: key, id });
  });
};

export class GraphQLEditorWorker {
  static simulateSort(args: WorkerEvents["simulateSort"]["args"]) {
    return send("simulateSort", args);
  }
  static validate(schema: string, libraries?: string) {
    return send("validate", { schema, libraries });
  }
  static generateCode(tree: ParserTree) {
    return send("parse", { tree });
  }
  static generateTree({
    schema,
    libraries,
    cutSchemaDefinition,
  }: {
    schema: string;
    libraries?: string;
    cutSchemaDefinition?: boolean;
  }) {
    return send("parseSchema", { schema, libraries, cutSchemaDefinition });
  }
  static getTokenAtPosition(
    document: string,
    position: Pick<IPosition, "character" | "line">
  ): Promise<ContextToken> {
    return send("token", {
      document,
      position: {
        line: position.line,
        character: position.character,
      },
    }).then(JSON.parse);
  }
}
