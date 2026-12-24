import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL(
    "../src/components/posts/PostCard.tsx",
    import.meta.url,
  ),
  "utf8",
);

test("PostCard uses the shared Avatar component", () => {
  assert.match(
    source,
    /import Avatar from ["']@\/components\/ui\/Avatar["']/,
  );
});

test("PostCard passes the author's name and avatar URL", () => {
  const avatar = source.match(/<Avatar\b[\s\S]*?\/>/);

  assert.ok(avatar, "Missing Avatar component");

  assert.match(avatar[0], /name=\{post\.author\.name\}/);
  assert.match(avatar[0], /src=\{post\.author\.avatarUrl\}/);
  assert.match(avatar[0], /size=["']sm["']/);
});

test("PostCard does not use the legacy initials-only implementation", () => {
  assert.doesNotMatch(source, /getAuthorInitials\(/);
});