import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ALPHA_PLUGIN } from "../../../../../tests/fixtures/catalogue";
import { InstallModal } from "./InstallModal";

function renderModal(onClose: () => void = vi.fn()) {
  return render(
    <MemoryRouter>
      <InstallModal plugin={ALPHA_PLUGIN} onClose={onClose} />
    </MemoryRouter>,
  );
}

describe("InstallModal", () => {
  it("presents the generated command, permissions and trust guidance accessibly", () => {
    renderModal();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleName(ALPHA_PLUGIN.name);
    expect(screen.getByText(ALPHA_PLUGIN.installation.command)).toBeInTheDocument();
    expect(screen.getByText(/Permissions requested \(2\)/i)).toBeInTheDocument();
    expect(screen.getByText("FileSystemRead")).toBeInTheDocument();
    expect(screen.getByText("ProcessExecution")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /new to the terminal\?/i })).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: /new to the terminal\?/i }),
    ).toHaveTextContent(/paste it into the terminal and press Enter/i);
    expect(screen.getByText(/Review before you trust/i)).toBeInTheDocument();
    expect(document.body).toHaveClass("modal-open");
  });

  it("copies the command to the clipboard and announces success", async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole("button", { name: /copy command/i }));

    expect(await navigator.clipboard.readText()).toBe(ALPHA_PLUGIN.installation.command);
    expect(await screen.findByRole("button", { name: /copied/i })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Copied to clipboard");
  });

  it("closes on Escape and from close controls, and restores focus on unmount", async () => {
    const user = userEvent.setup();
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.textContent = "Open install";
    document.body.appendChild(trigger);
    trigger.focus();

    const onClose = vi.fn();
    const view = renderModal(onClose);

    expect(screen.getByRole("dialog")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(2);

    view.unmount();
    expect(trigger).toHaveFocus();
    trigger.remove();
  });
});
