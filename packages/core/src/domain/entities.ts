type NodeKind = "installed_app" | "theme";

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
