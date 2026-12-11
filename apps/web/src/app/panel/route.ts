import { requireSonarSession } from "@/lib/session";

export async function GET(request: Request) {
  const session = await requireSonarSession("/panel");
}
