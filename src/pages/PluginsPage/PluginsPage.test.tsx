import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { PluginCatalogue } from "@/domain/catalogue/contract";
import { CatalogueProvider } from "@/features/catalogue/components/CatalogueProvider";
import { TEST_CATALOGUE } from "../../../tests/fixtures/catalogue";
import { PluginsPage } from "./PluginsPage";

function renderPage(
  options: {
    readonly initialEntry?: string;
    readonly loader?: () => Promise<PluginCatalogue>;
  } = {},
) {
  const loader = options.loader ?? (() => Promise.resolve(TEST_CATALOGUE));
  return render(
    <CatalogueProvider loader={loader}>
      <MemoryRouter initialEntries={[options.initialEntry ?? "/plugins"]}>
        <Routes>
          <Route path="/plugins" element={<PluginsPage />} />
          <Route path="/plugins/:slug" element={<h1>Plugin detail route</h1>} />
        </Routes>
      </MemoryRouter>
    </CatalogueProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PluginsPage", () => {
  it("loads the bundled catalogue with no runtime fetch, then searches and filters", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    renderPage();

    expect(screen.getByText(/Loading generated plugin catalogue/i)).toBeInTheDocument();
    const alphaLink = await screen.findByRole("link", { name: /View AIO Alpha plugin details/i });
    const betaLink = screen.getByRole("link", { name: /View AIO Beta plugin details/i });
    expect(alphaLink).toBeInTheDocument();
    expect(betaLink).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Search plugins"), "accessibility");
    expect(screen.getByRole("link", { name: /View AIO Beta plugin details/i })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /View AIO Alpha plugin details/i }),
    ).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText("Search plugins"));
    await user.click(screen.getByRole("button", { name: "Design 1" }));
    expect(screen.getByRole("status")).toHaveTextContent("Showing 1 of 2 plugins · Design");
    expect(
      screen.queryByRole("link", { name: /View AIO Alpha plugin details/i }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Web 1" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Showing 1 of 2 plugins · Design (1 selected)",
    );
    expect(screen.getByRole("link", { name: /View AIO Beta plugin details/i })).toBeInTheDocument();
  });

  it("shows an empty state with a reset action for non-matching filters", async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole("link", { name: /View AIO Alpha plugin details/i });
    await user.type(screen.getByLabelText("Search plugins"), "no-such-plugin");

    expect(screen.getByText(/No plugins match those filters/i)).toBeInTheDocument();
    const resetButtons = screen.getAllByRole("button", { name: /reset/i });
    await user.click(resetButtons[resetButtons.length - 1] as HTMLElement);

    expect(
      await screen.findByRole("link", { name: /View AIO Alpha plugin details/i }),
    ).toBeInTheDocument();
  });

  it("shows an accessible error state and recovers on retry", async () => {
    const user = userEvent.setup();
    const loader = vi
      .fn<() => Promise<PluginCatalogue>>()
      .mockRejectedValueOnce(new Error("Catalogue unavailable for test"))
      .mockResolvedValueOnce(TEST_CATALOGUE);

    renderPage({ loader });

    expect(await screen.findByRole("alert")).toHaveTextContent("Catalogue unavailable for test");
    await user.click(screen.getByRole("button", { name: /try again/i }));

    expect(
      await screen.findByRole("link", { name: /View AIO Alpha plugin details/i }),
    ).toBeInTheDocument();
    expect(loader).toHaveBeenCalledTimes(2);
  });
});
