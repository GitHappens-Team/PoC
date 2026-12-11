import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireSonarSession } from "@/lib/session";
import { NewStoreForm } from "./form";

export default async function NewStore() {
  await requireSonarSession("/panel/new-store");

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center p-4">
      <Card size="default" className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-3xl font-bold">Nuovo Store</CardTitle>
          <CardDescription>Connetti un nuovo store a Sonar</CardDescription>
        </CardHeader>
        <CardContent>
          <NewStoreForm />
        </CardContent>
      </Card>
    </div>
  );
}
