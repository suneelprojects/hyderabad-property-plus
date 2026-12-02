import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { oauthReturnPath } from "./oauth-return-path";

describe("OAuth return destinations", () => {
  test("preserves the authorization request after sign-in", () => {
    assert.equal(
      oauthReturnPath("/.lovable/oauth/consent?authorization_id=123#review"),
      "/.lovable/oauth/consent?authorization_id=123#review",
    );
  });
  test("rejects external redirect destinations", () => {
    for (const value of [
      "https://outside.example",
      "//outside.example",
      "/\\outside.example",
      "/\noutside.example",
      undefined,
    ]) {
      assert.equal(oauthReturnPath(value), "/");
    }
  });
});
