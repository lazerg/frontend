import { ContextProvider } from "@lit/context";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  apiContext,
  internationalizationContext,
} from "../../../../src/data/context";
import type { HassioAddonDetails } from "../../../../src/data/hassio/addon";
import { fetchHassioAddonInfo } from "../../../../src/data/hassio/addon";
import type {
  HomeAssistantApi,
  HomeAssistantInternationalization,
  Route,
} from "../../../../src/types";
import "../../../../src/panels/config/apps/ha-config-app-dashboard";

vi.mock("../../../../src/data/hassio/addon", () => ({
  fetchHassioAddonInfo: vi.fn(),
}));
vi.mock(
  "../../../../src/panels/config/apps/app-view/supervisor-app-router",
  () => {
    customElements.define(
      "supervisor-app-router",
      class extends HTMLElement {}
    );
    return {};
  }
);
vi.mock("../../../../src/layouts/hass-tabs-subpage", () => {
  customElements.define("hass-tabs-subpage", class extends HTMLElement {});
  return {};
});
vi.mock("../../../../src/layouts/hass-loading-screen", () => {
  customElements.define("hass-loading-screen", class extends HTMLElement {});
  return {};
});
vi.mock("../../../../src/layouts/hass-error-screen", () => {
  customElements.define("hass-error-screen", class extends HTMLElement {});
  return {};
});

const route = (path: string): Route => ({ prefix: "/config/app", path });

const createDashboard = async () => {
  const host = document.body.appendChild(document.createElement("div"));
  new ContextProvider(host, {
    context: apiContext,
    initialValue: { callWS: vi.fn() } as unknown as HomeAssistantApi,
  });
  new ContextProvider(host, {
    context: internationalizationContext,
    initialValue: {
      localize: (key: string) => key,
    } as unknown as HomeAssistantInternationalization,
  });
  const el = document.createElement("ha-config-app-dashboard");
  el.route = route("/core_ssh/info");
  host.appendChild(el);
  await el.updateComplete;
  return el;
};

describe("ha-config-app-dashboard", () => {
  afterEach(() => {
    vi.clearAllMocks();
    document.body.replaceChildren();
  });

  // The info tab only updates its own copy of the app from Supervisor events,
  // so the other tabs need fresh data after an update there.
  it("reloads the app when leaving the info tab", async () => {
    vi.mocked(fetchHassioAddonInfo).mockResolvedValue({
      slug: "core_ssh",
    } as HassioAddonDetails);
    const el = await createDashboard();
    expect(fetchHassioAddonInfo).toHaveBeenCalledTimes(1);

    el.route = route("/core_ssh/config");
    await el.updateComplete;
    expect(fetchHassioAddonInfo).toHaveBeenCalledTimes(2);
  });

  it("does not reload the app between other tabs", async () => {
    vi.mocked(fetchHassioAddonInfo).mockResolvedValue({
      slug: "core_ssh",
    } as HassioAddonDetails);
    const el = await createDashboard();
    el.route = route("/core_ssh/config");
    await el.updateComplete;
    vi.mocked(fetchHassioAddonInfo).mockClear();

    el.route = route("/core_ssh/logs");
    await el.updateComplete;
    expect(fetchHassioAddonInfo).not.toHaveBeenCalled();
  });
});
