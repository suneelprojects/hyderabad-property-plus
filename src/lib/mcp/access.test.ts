import { describe, test } from "node:test";
import { strict as assert } from "node:assert";

// Integration test against the running app, covering each SDK transport.
describe("Agent OAuth boundary", () => {
  for (const path of ["/mcp", "/.mcp/list-tools", "/.mcp/invoke-tool/list_locations"]) {
    test(`${path} denies anonymous callers`, async () => {
      const response = await fetch(`http://localhost:8080${path}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      });
      assert.equal(response.status, 401);
    });
  }
  test("invalid bearer tokens cannot call tools", async () => {
    const response = await fetch("http://localhost:8080/mcp", {
      method: "POST",
      headers: {
        authorization: "Bearer invalid-token",
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(response.status, 401);
  });
});
