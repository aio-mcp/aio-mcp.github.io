import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QuickStart } from "./QuickStart";

describe("QuickStart", () => {
  it("shows the CLI install command, copy action and installation guide link", () => {
    render(
      <MemoryRouter>
        <QuickStart />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { name: /install once, then add plugins/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("dotnet tool install --global AIO.Core")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /copy command/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /install guide/i })).toHaveAttribute(
      "href",
      "/docs/install",
    );
    expect(screen.getByText(/aio-mcp --version/)).toBeInTheDocument();
  });
});
