import { savedPostProxy } from "@/lib/savedPostProxy";

export async function GET(request: Request) {
  return savedPostProxy(request);
}