import { describe, expect, it } from "vitest";
import { OLD_HOSTS, oldHostRedirects } from "./old-hosts";

describe("oldHostRedirects", () => {
  it("does nothing until the real address is set", () => {
    expect(oldHostRedirects(undefined)).toEqual([]);
    expect(oldHostRedirects("   ")).toEqual([]);
    expect(oldHostRedirects("not a url")).toEqual([]);
  });

  it("forwards every old address to the real one, keeping the path", () => {
    const rules = oldHostRedirects("https://menu.makemeonline.in/");
    expect(rules).toHaveLength(OLD_HOSTS.length);
    for (const rule of rules) {
      expect(rule.destination).toBe("https://menu.makemeonline.in/:path");
      expect(rule.permanent).toBe(false);
    }
    expect(rules.map((r) => r.has[0].value)).toEqual([
      "fastmenu-app\\.netlify\\.app",
      "fast-menu-zeta\\.vercel\\.app",
    ]);
  });

  it("never sends an address to itself", () => {
    const rules = oldHostRedirects("https://fastmenu-app.netlify.app");
    expect(rules.map((r) => r.has[0].value)).toEqual(["fast-menu-zeta\\.vercel\\.app"]);
  });
});
