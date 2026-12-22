import React from "react";
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SECTION_LOADERS } from "./portalLoaders.js";
import { PortalProvider } from "./PortalContext.jsx";
import { usePortal } from "./portalStore.js";

const mocks = vi.hoisted(() => ({ onChange: null }));
vi.mock("../services/realtime.js", () => ({
  PORTAL_RESOURCES: [],
  useUpdatesConnection: () => "live",
  useResourceUpdates: (callback) => {
    mocks.onChange = callback;
  },
}));
vi.mock("../services/apiClient.js", () => ({
  apiRequest: async (path) => ({
    data: path.startsWith("/notification?") ? [{ id: "n1" }] : [],
  }),
}));
vi.mock("../services/portalApi.js", () => ({
  portalRequest: async (path) =>
    path === "/profile" ? { name: "An" } : { records: [], files: [] },
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Counts() {
  const { data } = usePortal();
  return <p>counts:{data.schedules.length},{data.notifications.length}</p>;
}

it.each(["initial", "realtime"])(
  "chờ đủ dữ liệu khi %s trả về trước",
  async (first) => {
    const initial = Promise.withResolvers();
    const realtime = Promise.withResolvers();
    const later = Promise.withResolvers();
    vi.spyOn(SECTION_LOADERS, "schedules")
      .mockReturnValueOnce(initial.promise)
      .mockReturnValueOnce(realtime.promise)
      .mockReturnValueOnce(later.promise);

    render(<PortalProvider><Counts /></PortalProvider>);
    const refresh = () => mocks.onChange({ resources: ["room"] });
    const update = refresh();
    const resolveInitial = () => initial.resolve({ schedules: [] });
    const resolveRealtime = () => {
      realtime.resolve({ schedules: [{ id: "new" }] });
      return update;
    };
    const [early, late] = first === "initial"
      ? [resolveInitial, resolveRealtime]
      : [resolveRealtime, resolveInitial];

    await act(async () => early());
    expect(screen.getByRole("status")).toHaveTextContent("Đang tải dữ liệu");
    expect(screen.queryByText(/counts:/)).toBeNull();

    await act(async () => late());
    const counts = screen.getByText("counts:1,1");
    const pending = refresh();
    expect(counts).toBeInTheDocument();
    await act(async () => {
      later.resolve({ schedules: [] });
      await pending;
    });
    expect(screen.getByText("counts:0,1")).toBe(counts);
  },
);
