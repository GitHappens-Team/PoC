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

export type GraphConfidence =
  | "accertato"
  | "probabile"
  | "ipotizzato";

export type GraphEvidence =
  | {
      source: "theme_code";
      filename: string;
      line: number;
    }
  | {
      source: "shopify_api";
      field: string;
    };

export type GraphEdge = {
  sourceId: string;
  targetId: string;
  kind: "contains" | "references";
  confidence: GraphConfidence;
  reason: string;
  evidence: [GraphEvidence, ...GraphEvidence[]];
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


