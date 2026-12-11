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

export default async function NewStore() {
  const session = await requireSonarSession("/panel/store/new");
  const orgs = await listUserOrganizations(db, decorateUser(session));

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center p-4">
      <Card size="default" className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-3xl font-bold">Nuovo Store</CardTitle>
          <CardDescription>Connetti un nuovo store a Sonar</CardDescription>
        </CardHeader>
        <CardContent>
          <NewStoreForm orgs={orgs} />
        </CardContent>
      </Card>
    </div>
  );
}
