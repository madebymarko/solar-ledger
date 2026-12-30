import { expect, test } from "vitest";
import { readSession, signSession } from "@/lib/session-token";

test("a signed session is read back", () => {
  expect(readSession(signSession("user-owner"))).toBe("user-owner");
});

test("a bare or altered user id is refused", () => {
  const [, sig] = signSession("user-tenant-1").split(".");
  expect(readSession("user-owner")).toBeNull();
  expect(readSession(`user-owner.${sig}`)).toBeNull();
  expect(readSession(undefined)).toBeNull();
});
