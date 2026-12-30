"use client";

import "@xyflow/react/dist/style.css";
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";

export type DependencyGraphNode = {
  id: string;
  label: string;
  type?: string;
};

export type DependencyGraphEdge = {
  sourceId: string;
  targetId: string;
  kind?: "contains" | "references";
  confidence?: "accertato" | "probabile" | "ipotizzato";
  reason?: string;
  evidence?: unknown[];
};

export function DependencyGraph({
  nodes,
  edges,
}: {
  nodes: DependencyGraphNode[];
  edges: DependencyGraphEdge[];
}) {
  const types = [...new Set(nodes.map((node) => node.type ?? "Unknown"))];
  const typeIndex = new Map(types.map((type, index) => [type, index]));
  const nodeIds = new Set(nodes.map((node) => node.id));

  const reactFlowNodes: Node<{ label: string; type: string }>[] = nodes.map(
    (node) => {
      const type = node.type ?? "Unknown";
      const peers = nodes.filter(
        (candidate) => (candidate.type ?? "Unknown") === type,
      );
      const peerIndex = peers.findIndex((candidate) => candidate.id === node.id);

      return {
        id: node.id,
        position: {
          x: 120 + (typeIndex.get(type) ?? 0) * 260,
          y: 120 + peerIndex * 120,
        },
        data: { label: node.label, type },
      };
    },
  );

  const reactFlowEdges: Edge[] = edges
    .filter(
      (edge) =>
        nodeIds.has(edge.sourceId) && nodeIds.has(edge.targetId),
    )
    .map((edge) => ({
      id: `${edge.sourceId}-${edge.targetId}`,
      source: edge.sourceId,
      target: edge.targetId,
      markerEnd: { type: MarkerType.ArrowClosed },
      label: "depends on",
    }));

  if (nodes.length === 0) {
    return (
      <div className="flex min-h-96 items-center justify-center rounded-lg border border-card-border bg-card text-sm text-ink-muted">
        No graph data is stored for this store.
      </div>
    );
  }

  return (
    <div className="h-[620px] w-full overflow-hidden rounded-lg border border-card-border bg-card">
      <ReactFlow
        nodes={reactFlowNodes}
        edges={reactFlowEdges}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        nodesFocusable
        edgesFocusable
        proOptions={{ hideAttribution: true }}
      >
        <Background />
        <Controls />
        <MiniMap
          nodeColor={(node) => {
            const type = String(node.data.type ?? "");
            if (type === "theme") return "#2563eb";
            if (type === "installed_app") return "#16a34a";
            if (type === "metafield_definition") return "#9333ea";
            return "#64748b";
          }}
        />
      </ReactFlow>
    </div>
  );
}
