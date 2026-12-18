import { UserStore } from "@repo/store";
import { scanThemes } from "./scan_apps.poc.step";

export async function scanStore(store: UserStore) {
  "use workflow";

  await scanThemes(store);
}
