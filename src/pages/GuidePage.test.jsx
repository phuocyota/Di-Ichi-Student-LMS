import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import GuidePage, { guideSections } from "./GuidePage.jsx";

it("hiển thị mục lục và liên kết tới từng chức năng", () => {
  render(<MemoryRouter><GuidePage /></MemoryRouter>);
  expect(screen.getByRole("heading", { name: "Hướng dẫn sử dụng" })).toBeTruthy();
  const toc = screen.getByRole("navigation", { name: "Mục lục hướng dẫn" });
  expect(toc.querySelectorAll("a")).toHaveLength(guideSections.length);
  for (const section of guideSections) {
    expect(screen.getByRole("link", { name: `${section.action} →` }).getAttribute("href")).toBe(section.path);
  }
});
