import { requireSession } from "@/lib/session";

export async function GET(request: Request) {
    const session = await requireSession("/panel");

    
}