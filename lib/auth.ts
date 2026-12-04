// STUB: replaced by the D1/auth branch
import type { Church } from "@/lib/domain";

export async function stewardOf(request: Request): Promise<string | null> {
  void request;
  return null;
}

export function publicView(church: Church): Church {
  return church;
}
