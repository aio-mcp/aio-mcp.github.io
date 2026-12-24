import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CategoryGroupFacet } from "@/domain/catalogue/queries";
import { PluginFilters, type PluginFiltersProps } from "./PluginFilters";

const GROUPS: readonly CategoryGroupFacet[] = [
  {
    id: "design",
    label: "Design",
    count: 2,
    children: [
      { id: "design.web", label: "Web", count: 2 },
      { id: "design.games", label: "Games", count: 1 },
    ],
  },
  {
    id: "engineering",
    label: "Engineering",
    count: 3,
    children: [
      { id: "software.typescript-engineering", label: "TypeScript", count: 1 },
      { id: "software.react-engineering", label: "React", count: 1 },
    ],
  },
  {
    id: "version-control",
    label: "Version Control",
    count: 1,
    children: [],
  },
];

function renderFilters(overrides: Partial<PluginFiltersProps> = {}) {
  const props: PluginFiltersProps = {
    query: "",
    sort: "name",
    selectedBase: null,
    selectedCategories: [],
    categoryGroups: GROUPS,
    resultCount: 5,
    totalCount: 5,
    hasActiveFilters: false,
    onQueryChange: vi.fn(),
    onSortChange: vi.fn(),
    onSelectBase: vi.fn(),
    onToggleCategory: vi.fn(),
    onClearChildCategories: vi.fn(),
    onClearCategories: vi.fn(),
    onReset: vi.fn(),
    ...overrides,
  };
  render(<PluginFilters {...props} />);
  return props;
}

describe("PluginFilters", () => {
  it("shows base categories first and reveals framework children only after a base is selected", async () => {
    const user = userEvent.setup();
    const props = renderFilters();

    expect(screen.getByRole("button", { name: "All 5" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Design 2" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: "Engineering 3" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Version Control 1" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "TypeScript 1" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Engineering 3" }));
    expect(props.onSelectBase).toHaveBeenCalledWith("engineering");
  });

  it("handles search, sort, framework children and reset callbacks", async () => {
    const user = userEvent.setup();
    const props = renderFilters({
      selectedBase: "engineering",
      selectedCategories: ["software.typescript-engineering"],
      hasActiveFilters: true,
      resultCount: 1,
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Showing 1 of 5 plugins · Engineering (1 selected)",
    );
    expect(screen.getByRole("button", { name: "TypeScript 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "React 1" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    fireEvent.change(screen.getByLabelText("Search plugins"), { target: { value: "alpha" } });
    expect(props.onQueryChange).toHaveBeenLastCalledWith("alpha");

    await user.selectOptions(screen.getByLabelText("Sort by"), "updated");
    expect(props.onSortChange).toHaveBeenCalledWith("updated");

    await user.click(screen.getByRole("button", { name: "React 1" }));
    expect(props.onToggleCategory).toHaveBeenCalledWith("software.react-engineering");

    await user.click(screen.getByRole("button", { name: /clear engineering filters/i }));
    expect(props.onClearChildCategories).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /^All Engineering 3$/ }));
    expect(props.onClearChildCategories).toHaveBeenCalledTimes(2);

    await user.click(screen.getByRole("button", { name: /clear category filter/i }));
    expect(props.onClearCategories).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /reset search, filters and sort/i }));
    expect(props.onReset).toHaveBeenCalledTimes(1);
  });

  it("hides reset controls when no filter is active and handles All chip", async () => {
    const user = userEvent.setup();
    const props = renderFilters();

    expect(
      screen.queryByRole("button", { name: /reset search, filters and sort/i }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "All 5" }));
    expect(props.onClearCategories).toHaveBeenCalledTimes(1);
  });
});
