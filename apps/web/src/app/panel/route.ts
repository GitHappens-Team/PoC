import { redirect } from "next/navigation";
import { listUserStores } from "@repo/store";
import { decorateUser } from "@repo/user/model";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";

/** Entry point of the panel: the user's first store, or the form to connect one. */
export async function GET() {
  const session = await requireSonarSession("/panel");

  const [first] = await listUserStores(db, decorateUser(session));
  redirect(first ? `/panel/store/${first.storeId}` : "/panel/store/new");
}
