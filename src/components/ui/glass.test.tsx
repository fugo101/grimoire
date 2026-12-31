import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { Button, buttonRender } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { TabBar, TabBarItem } from "@/components/ui/tab-bar";
import { TabsList, TabsTab } from "@/components/ui/tabs";

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }));

/**
 * The kernel measures and paints in the browser. What must not wait for that is
 * checked here, in the markup a cold open shows first.
 */
describe("glass in the server's HTML", () => {
  it("has the bar's material and its current link already", () => {
    const html = renderToString(
      <TabBar>
        <TabBarItem href="/dashboard" exact>
          A
        </TabBarItem>
        <TabBarItem href="/dashboard/manage">B</TabBarItem>
      </TabBar>
    );
    expect(html).toContain("liqui-glass__tint");
    expect(html.match(/<a /g)).toHaveLength(2);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/<a [^>]*href="\/dashboard"/);
  });

  it("marks a link that stands for several screens on each of them", () => {
    const html = renderToString(
      <TabBar>
        <TabBarItem href="/dashboard/transactions">A</TabBarItem>
        <TabBarItem href="/dashboard/manage/links" within="/dashboard">
          B
        </TabBarItem>
      </TabBar>
    );
    expect(html.match(/<a [^>]*aria-current="page"[^>]*>/g)).toEqual([
      expect.stringContaining('href="/dashboard/manage/links"'),
    ]);
  });

  it("shows the current tab over its indicator, so that its ring is seen", () => {
    const html = renderToString(
      <TabsList>
        <TabsTab href="/dashboard" exact>
          A
        </TabsTab>
        <TabsTab href="/dashboard/manage">B</TabsTab>
      </TabsList>
    );
    const [current, other] = html.split("<li").slice(1);
    expect(current).toMatch(/liqui-glass__tint.*<a [^>]*aria-current="page"/);
    expect(other).not.toContain("liqui-glass");
  });

  it("has a switch that is on as on", () => {
    const html = renderToString(<Switch checked aria-label="A" />);
    expect(html).toContain('aria-checked="true"');
    // In rem, or it would stay small beside a reader's large text.
    expect(html).toContain("width:2.5rem;height:1.125rem");
  });
});

describe("a button's material", () => {
  it("is glass by default, which only Base UI makes a button", () => {
    const html = renderToString(<Button>A</Button>);
    expect(html).toMatch(/^<div[^>]* role="button"/);
    expect(html).toContain("liqui-glass--clear");
  });

  it("is a real button when solid, so that it can submit a form", () => {
    const html = renderToString(
      <Button variant="accent" type="submit">
        A
      </Button>
    );
    expect(html).toMatch(/^<button[^>]* type="submit"/);
    expect(html).not.toContain("liqui-glass");
  });

  it("is what Base UI is told of what composes it", () => {
    expect(buttonRender(<Button>A</Button>).nativeButton).toBe(false);
    expect(buttonRender(<Button variant="danger">A</Button>).nativeButton).toBe(
      true
    );
  });
});
