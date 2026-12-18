type NodeKind = "installed_app";

interface BaseNode {
  id: string;
  node_kind: NodeKind;
}

interface InstalledAppNode extends BaseNode {
  node_kind: "installed_app";
  app: any;
}
