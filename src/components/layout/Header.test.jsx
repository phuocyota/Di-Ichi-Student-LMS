import React from "react";
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import { PortalContext } from "../../portal/portalStore.js";
import Header from "./Header.jsx";

afterEach(cleanup);

it("opens the mobile links, restores focus on Escape and closes on navigation", () => {
  const data = { profile: { name: "An" }, notifications: [] };
  render(
    <MemoryRouter>
      <PortalContext.Provider value={{ data }}>
        <Header />
      </PortalContext.Provider>
    </MemoryRouter>,
  );
  const menu = screen.getByRole("button", { name: "Menu" });
  expect(menu).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(menu);
  expect(menu).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("button", { name: "Đăng xuất" })).toBeVisible();
  const library = screen.getByRole("link", { name: "Thư viện bài giảng" });
  expect(library).toHaveAttribute("href", "/lesson-library");
  library.focus();
  fireEvent.keyDown(library, { key: "Escape" });
  expect(menu).toHaveFocus();
  expect(menu).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(menu);
  fireEvent.click(screen.getByRole("link", { name: "Hướng dẫn" }));
  expect(menu).toHaveAttribute("aria-expanded", "false");
});
