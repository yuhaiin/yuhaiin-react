import { expect, it } from "vitest";
import { normalizeProtocol } from "./node";
import { normalizeResolver, type Resolver } from "./resolver";

it("keeps the post-quantum mode an older Core still enforces", () => {
  const saved = { id: "a", type: "dot", host: "dns.example", pqMode: "require" } as Partial<Resolver>;
  expect(normalizeResolver({ ...saved, host: "other.example" })).toMatchObject({ host: "other.example", pqMode: "require" });
  expect(normalizeResolver({ id: "b" })).not.toHaveProperty("pqMode");
  expect(normalizeProtocol({ type: "ssh", ssh: { pq_mode: "require" } })).toMatchObject({ ssh: { pq_mode: "require" } });
});
