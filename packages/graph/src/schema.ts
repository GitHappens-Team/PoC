import {
  graphql,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLScalarType,
  GraphQLSchema,
  GraphQLString,
  Kind,
  type ValueNode,
} from "graphql";
import type { GraphRepository, ResolvedNode } from "./types";

function parseLiteral(ast: ValueNode): unknown {
  switch (ast.kind) {
    case Kind.STRING:
    case Kind.BOOLEAN:
      return ast.value;
    case Kind.INT:
    case Kind.FLOAT:
      return Number(ast.value);
    case Kind.NULL:
      return null;
    case Kind.ENUM:
      return ast.value;
    case Kind.VARIABLE:
      return undefined;
    case Kind.LIST:
      return ast.values.map(parseLiteral);
    case Kind.OBJECT:
      return Object.fromEntries(
        ast.fields.map((field) => [field.name.value, parseLiteral(field.value)]),
      );
  }
}

export function createGraphSchema(repository: GraphRepository): GraphQLSchema {
  const JSONScalar = new GraphQLScalarType({
    name: "JSON",
    serialize: (value) => value,
    parseValue: (value) => value,
    parseLiteral,
  });

  let NodeType: GraphQLObjectType;
  NodeType = new GraphQLObjectType({
    name: "GraphNode",
    fields: () => ({
      id: { type: new GraphQLNonNull(GraphQLString) },
      label: { type: new GraphQLNonNull(GraphQLString) },
      type: { type: GraphQLString },
      metadata: { type: JSONScalar },
      source: { type: GraphQLString },
      externalId: { type: GraphQLString },
      storeDomain: { type: GraphQLString },
      dependencies: {
        type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(NodeType))),
        resolve: (node: ResolvedNode) => node.dependencies,
      },
      dependents: {
        type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(NodeType))),
        resolve: (node: ResolvedNode) => node.dependents,
      },
    }),
  });

  const EdgeType = new GraphQLObjectType({
    name: "GraphEdge",
    fields: {
      sourceId: { type: new GraphQLNonNull(GraphQLString) },
      targetId: { type: new GraphQLNonNull(GraphQLString) },
      kind: { type: GraphQLString },
      confidence: { type: GraphQLString },
      reason: { type: GraphQLString },
      evidence: { type: JSONScalar },
    },
  });

  const GraphType = new GraphQLObjectType({
    name: "Graph",
    fields: {
      nodes: {
        type: new GraphQLNonNull(
          new GraphQLList(new GraphQLNonNull(NodeType)),
        ),
      },
      edges: {
        type: new GraphQLNonNull(
          new GraphQLList(new GraphQLNonNull(EdgeType)),
        ),
      },
    },
  });

  const QueryType = new GraphQLObjectType({
    name: "Query",
    fields: {
      graph: {
        type: new GraphQLNonNull(GraphType),
        async resolve() {
          const nodes = await repository.listNodes();
          const resolvedNodes = new Map<string, ResolvedNode>();

          for (const node of nodes) {
            resolvedNodes.set(node.id, {
              id: node.id,
              label: node.label,
              type: node.type,
              metadata: node.metadata,
              source: node.source,
              externalId: node.externalId,
              storeDomain: node.storeDomain,
              dependencies: [],
              dependents: [],
            });
          }

          const edges = nodes.flatMap((node) =>
            node.dependencies.map((targetId) => ({
              sourceId: node.id,
              targetId,
            })),
          );
          for (const node of nodes) {
            const resolved = resolvedNodes.get(node.id)!;
            for (const targetId of node.dependencies) {
              const target = resolvedNodes.get(targetId);
              if (!target) continue;
              resolved.dependencies.push(target);
              target.dependents.push(resolved);
              edges.push({ sourceId: node.id, targetId });
            }
          }

          const resolvedNodeList = nodes
            .map((node) => resolvedNodes.get(node.id))
            .filter((node): node is ResolvedNode => Boolean(node));

          return { nodes: resolvedNodeList, edges };
        },
      },
    },
  });

  return new GraphQLSchema({ query: QueryType });
}

export function executeGraphQuery(
  repository: GraphRepository,
  source: string,
) {
  return graphql({
    schema: createGraphSchema(repository),
    source,
  });
}
