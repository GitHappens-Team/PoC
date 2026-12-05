import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { IconPlus } from "@tabler/icons-react";

export default async function NewStore() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center p-4">
      <Card size="default" className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-3xl font-bold">Nuovo Store</CardTitle>
          <CardDescription>Connetti un nuovo store a Sonar</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full" size="lg">
            <IconPlus /> Connetti
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
