import { Alert } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { listUserOrganizations } from "@repo/organization";
import { decorateUser } from "@repo/user/model";
import { NewStoreForm } from "./form";

/** Why the last connection attempt failed, set by the OAuth callback. */
const connectionErrors: Record<string, string> = {
  expired:
    "The connection timed out or was finished in another browser. Please try again.",
  invalid: "Shopify's response couldn't be verified. Please try again.",
  rejected:
    "Shopify didn't grant access to the store. Check the app's settings and try again.",
  org: "You're no longer a member of the organization you picked.",
  failed: "Something went wrong while connecting the store. Please try again.",
};

export default async function NewStore({
  searchParams,
}: PageProps<"/panel/store/new">) {
  const session = await requireSonarSession("/panel/store/new");
  const { error } = await searchParams;
  const errorMessage =
    typeof error === "string" && Object.hasOwn(connectionErrors, error)
      ? connectionErrors[error]
      : undefined;
  const orgs = await listUserOrganizations(db, decorateUser(session));

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center p-4">
      <Card size="default" className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-3xl font-bold">Nuovo Store</CardTitle>
          <CardDescription>Connetti un nuovo store a Sonar</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {errorMessage && <Alert>{errorMessage}</Alert>}
          <NewStoreForm orgs={orgs} />
        </CardContent>
      </Card>
    </div>
  );
}
