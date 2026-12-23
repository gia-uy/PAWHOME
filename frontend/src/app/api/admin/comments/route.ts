import { adminContentProxy } from "@/lib/adminContentProxy";

export function GET(request: Request) {
  return adminContentProxy(
    request,
    "comments"
  );
}