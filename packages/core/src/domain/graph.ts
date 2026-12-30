export type Confidence =
  | "accertato"
  | "probabile"
  | "ipotizzato";

export interface SourceLocation {
  filename: string;
  line: number;
}

export type Reference =
  | { kind: "file"; at: SourceLocation; target: string }
  | {
      kind: "metafield";
      at: SourceLocation;
      owner: string | null;
      namespace: string;
      key: string;
    }
  | { kind: "dynamic"; at: SourceLocation; code: string };

export type Evidence =
  | ({ source: "theme_code" } & SourceLocation)
  | { source: "shopify_api"; field: string };

export interface Edge {
  from: string;
  to: string;
  kind: "contains" | "references";
  confidence: Confidence;
  reason: string;
  evidence: [Evidence, ...Evidence[]];
}

export interface UnresolvedReference {
  from: string;
  reference: Reference;
  reason: "dynamic" | "target_not_found";
}
