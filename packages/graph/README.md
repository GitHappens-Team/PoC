# Graph

Object-agnostic GraphQL types for dependency graphs.

`createScanGraphRepository` reads the latest scan saved for a store from
`sonar_scan` and `sonar_scan_node`. It applies the repository RLS context and
never exposes nodes without store authorization.

```ts
import {
  createScanGraphRepository,
  executeGraphQuery,
} from "@repo/graph";

const repository = createScanGraphRepository(
  db,
  session.internal.claims,
  storeId,
  { storeDomain: store.storeFqdn },
);

const result = await executeGraphQuery(
  repository,
  `{ graph { nodes { id label type metadata } edges { sourceId targetId } } }`,
);
```
