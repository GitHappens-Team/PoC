export type GraphNode = {
  id: string;
  label: string;
  type?: string;
  metadata?: unknown;
  source?: string;
  externalId?: string;
  storeDomain?: string;
  dependencies: string[];
};

export type GraphRepository = {
  listNodes(): Promise<GraphNode[]>;
};

export type ResolvedNode = {
  id: string;
  label: string;
  type?: string;
  metadata?: unknown;
  source?: string;
  externalId?: string;
  storeDomain?: string;
  dependencies: ResolvedNode[];
  dependents: ResolvedNode[];
};


