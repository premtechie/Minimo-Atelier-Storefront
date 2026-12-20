import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushJourney, journeyWorthy, MAX_EVENTS, nameThisPage, noteStep } from "@/lib/journey";

class Store {
  m = new Map<string, string>();
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
}

let beacons: string[] = [];
beforeEach(async () => {
  beacons = [];
  const store = new Store();
  vi.stubGlobal("sessionStorage", store);
  vi.stubGlobal("location", { pathname: "/product/BOT-012" });
  vi.stubGlobal("window", { screen: { width: 390, height: 844 } });
  vi.stubGlobal("navigator", {
    sendBeacon: (_url: string, blob: Blob) => {
      void blob.text().then((t) => beacons.push(t));
      return true;
    },
  });
});

const pending = () => JSON.parse(sessionStorage.getItem("minimo-journey-v1") || "[]");

describe("journey", () => {
  it("keeps steps worth reporting, not page-view echoes", () => {
    expect(journeyWorthy("add_to_cart")).toBe(true);
    expect(journeyWorthy("whatsapp_click")).toBe(true);
    expect(journeyWorthy("product_view")).toBe(false);
    expect(journeyWorthy("visit")).toBe(false);
    expect(journeyWorthy("whatsapp_floating_chat_button")).toBe(false);
  });

  it("records a page once and names its product", () => {
    noteStep("page", "Product page (BOT-012)", 1000);
    noteStep("page", "Product page (BOT-012)", 1500);
    nameThisPage("Unicorn Bottle · BOT-012");
    noteStep("add_to_cart", "Unicorn Bottle", 3000);
    expect(pending()).toEqual([
      { t: 1000, k: "page", p: "/product/BOT-012", l: "Unicorn Bottle · BOT-012" },
      { t: 3000, k: "add_to_cart", p: "/product/BOT-012", l: "Unicorn Bottle" },
    ]);
  });

  it("turns a product named before its page view into the page view", () => {
    nameThisPage("Unicorn Bottle · BOT-012");
    noteStep("page", "Product page (BOT-012)");
    expect(pending()).toMatchObject([{ k: "page", p: "/product/BOT-012", l: "Unicorn Bottle · BOT-012" }]);
    expect(pending()).toHaveLength(1);
  });

  it("sends pending steps in one beacon and only once", async () => {
    noteStep("page", "Home page", 1);
    flushJourney({ ref: "MA-ABCDE", source: "Facebook / Instagram", landing: "Home page" });
    flushJourney({ ref: "MA-ABCDE", source: "Facebook / Instagram", landing: "Home page" });
    await new Promise((r) => setTimeout(r, 0));
    expect(beacons).toHaveLength(1);
    const body = JSON.parse(beacons[0]);
    expect(body).toMatchObject({ ref: "MA-ABCDE", screen: "390x844", events: [{ k: "page", l: "Home page" }] });
    expect(pending()).toEqual([]);
  });

  it("stops at the cap", () => {
    for (let i = 0; i < MAX_EVENTS + 20; i++) noteStep(`step_${i}`, undefined, i);
    expect(pending()).toHaveLength(MAX_EVENTS);
  });
});
