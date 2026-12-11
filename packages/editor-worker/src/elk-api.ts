import { Worker } from "@qix/elkjs-patched/lib/elk-worker";

export type LayoutOptions = Record<string, string>;

export type ElkPoint = {
  x: number;
  y: number;
};

export type ElkGraphElement = {
  id?: string;
  labels?: ElkLabel[];
  layoutOptions?: LayoutOptions;
};

export type ElkShape = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
} & ElkGraphElement;

export type ElkNode = {
  id: string;
  children?: ElkNode[];
  ports?: ElkPort[];
  edges?: ElkExtendedEdge[];
} & ElkShape;

export type ElkPort = {
  id: string;
} & ElkShape;

export type ElkLabel = {
  text?: string;
} & ElkShape;

export type ElkEdge = {
  id: string;
  junctionPoints?: ElkPoint[];
} & ElkGraphElement;

export type ElkExtendedEdge = {
  sources: string[];
  targets: string[];
  sections?: ElkEdgeSection[];
} & ElkEdge;

export type ElkEdgeSection = {
  id: string;
  startPoint: ElkPoint;
  endPoint: ElkPoint;
  bendPoints?: ElkPoint[];
  incomingShape?: string;
  outgoingShape?: string;
  incomingSections?: string[];
  outgoingSections?: string[];
} & ElkGraphElement;

export type ElkLayoutArguments = {
  layoutOptions?: LayoutOptions;
  logging?: boolean;
  measureExecutionTime?: boolean;
};

export type ElkCommonDescription = {
  id?: string;
  name?: string;
  description?: string;
};

export type ElkLayoutAlgorithmDescription = {
  category?: string;
  knownOptions?: string[];
  supportedFeatures?: string[];
} & ElkCommonDescription;

export type ElkLayoutCategoryDescription = {
  knownLayouters?: string[];
} & ElkCommonDescription;

export type ElkLayoutOptionDescription = {
  group?: string;
  type?: string;
  targets?: string[];
} & ElkCommonDescription;

/**
 * RPC envelope sent to the in-process GWT ELK worker:
 * `{ data: { id, cmd, ...payload } }`, dispatched via `worker.dispatcher`.
 */
export type ElkWorkerRequest = {
  data: { id: number; cmd: string } & Record<string, unknown>;
};

/**
 * Answer envelope posted back by the worker. Either a payload (`data`)
 * or a GWT-style serialized exception (`error`).
 */
export type ElkWorkerResponse =
  | { id: number; data: unknown; error?: undefined }
  | { id: number; error: ElkGwtError; data?: undefined };

/** GWT-style nested exception carrier (shape varies with minification). */
export interface ElkGwtException {
  cause?: { backingJsObject?: ElkGwtError };
  backingJsObject?: ElkGwtError;
}

export interface ElkGwtError {
  __java$exception?: ElkGwtException;
  cause?: ElkGwtError;
  message?: string;
}

type PendingRequest = {
  resolve: (result: unknown) => void;
  reject: (error: ElkGwtError) => void;
};

/**
 * Minimal typed surface actually consumed by `validation.worker.ts`.
 */
export interface ElkLayoutApi {
  layout(graph: ElkNode, args?: ElkLayoutArguments): Promise<ElkNode>;
}

export class ElkApi implements ElkLayoutApi {
  private readonly worker: Worker;
  private id = 0;
  private readonly resolvers = new Map<number, PendingRequest>();
  private initialized = false;
  private initPromise?: Promise<void>;

  constructor() {
    this.worker = new Worker();
    this.worker.onmessage = (answer: { data: unknown }) => {
      const json = answer.data as ElkWorkerResponse;
      const resolver = this.resolvers.get(json.id);
      if (resolver) {
        this.resolvers.delete(json.id);
        if (json.error) {
          this.convertGwtStyleError(json.error);
          resolver.reject(json.error);
        } else {
          resolver.resolve(json.data);
        }
      }
    };
  }

  public async layout(
    graph: ElkNode,
    args?: ElkLayoutArguments
  ): Promise<ElkNode> {
    const layoutOptions = args?.layoutOptions ?? {};
    const logging = args?.logging ?? false;
    const measureExecutionTime = args?.measureExecutionTime ?? false;

    await this.ensureInitialized();

    return this.run<ElkNode>("layout", {
      graph,
      layoutOptions,
      options: {
        logging,
        measureExecutionTime,
      },
    });
  }

  public async knownLayoutAlgorithms(): Promise<
    ElkLayoutAlgorithmDescription[]
  > {
    await this.ensureInitialized();

    return this.run<ElkLayoutAlgorithmDescription[]>("algorithms");
  }

  public async knownLayoutOptions(): Promise<ElkLayoutOptionDescription[]> {
    await this.ensureInitialized();

    return this.run<ElkLayoutOptionDescription[]>("options");
  }

  public async knownLayoutCategories(): Promise<
    ElkLayoutCategoryDescription[]
  > {
    await this.ensureInitialized();

    return this.run<ElkLayoutCategoryDescription[]>("categories");
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.initialized && !this.initPromise) {
      this.initPromise = this.init().catch((error: unknown) => {
        // allow retrying registration after a failed init
        this.initPromise = undefined;
        throw error;
      });
    }
    return this.initPromise ?? Promise.resolve();
  }

  private async init() {
    await this.run<void>("register", { algorithms: ["layered"] });
    this.initialized = true;
  }

  private run<T>(
    cmd: string,
    options: Record<string, unknown> = {}
  ): Promise<T> {
    const id = this.id++;
    const message: ElkWorkerRequest = { data: { id, cmd, ...options } };

    return new Promise<T>((resolve, reject) => {
      this.resolvers.set(id, {
        resolve: (result) => resolve(result as T),
        reject,
      });

      this.worker.dispatcher.dispatch(message);
    });
  }

  private convertGwtStyleError(error?: ElkGwtError) {
    if (!error) {
      return;
    }

    // Somewhat flatten the way GWT stores nested exception(s)
    const javaException = error.__java$exception;
    if (javaException) {
      // Note that the property name of the nested exception is different
      // in the non-minified ('cause') and the minified (not deterministic) version.
      // Hence, the version below only works for the non-minified version.
      // However, as the minified stack trace is not of much use anyway, one
      // should switch the used version for debugging in such a case.
      if (javaException.cause && javaException.cause.backingJsObject) {
        error.cause = javaException.cause.backingJsObject;
        this.convertGwtStyleError(error.cause);
      }

      delete error.__java$exception;
    }
  }
}
