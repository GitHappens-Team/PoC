type NodeKind = "installed_app" | "theme" | "metafield_definition";

interface BaseNode {
  id: string;
  node_kind: NodeKind;
}

interface InstalledAppNode extends BaseNode {
  node_kind: "installed_app";
  app: any;
}

interface ThemeNode extends BaseNode {
  node_kind: "theme";
}

interface MetafieldDefinitionNode extends BaseNode {
  node_kind: "metafield_definition";
}
