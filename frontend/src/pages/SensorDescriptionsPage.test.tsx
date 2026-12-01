import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  listSensorDescriptions,
  updateSensorDescription,
} from "../api/datasets";
import { SensorDescriptionsPage } from "./SensorDescriptionsPage";

vi.mock("../api/datasets", () => ({
  listSensorDescriptions: vi.fn(),
  updateSensorDescription: vi.fn(),
}));

describe("SensorDescriptionsPage", () => {
  beforeEach(() => {
    vi.mocked(listSensorDescriptions).mockResolvedValue({ Time: "Log time" });
    vi.mocked(updateSensorDescription).mockReset();
  });

  it("adds, edits and deletes descriptions with the password", async () => {
    const user = userEvent.setup();
    vi.mocked(updateSensorDescription).mockResolvedValue({
      name: "",
      description: "",
    });
    render(<SensorDescriptionsPage />);
    const timeInput = await screen.findByLabelText("Time description");

    await user.clear(timeInput);
    await user.type(timeInput, " Elapsed ");
    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();

    await user.type(screen.getByLabelText("Upload password"), "pw");
    await user.click(save);
    expect(updateSensorDescription).toHaveBeenLastCalledWith(
      "Time",
      "Elapsed",
      "pw",
    );

    await user.type(
      screen.getByLabelText("New sensor (exact channel name)"),
      "Analog Input #1",
    );
    await user.type(screen.getByLabelText("Description"), "Pedal");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(updateSensorDescription).toHaveBeenLastCalledWith(
      "Analog Input #1",
      "Pedal",
      "pw",
    );
    expect(
      await screen.findByLabelText("Analog Input #1 description"),
    ).toHaveValue("Pedal");

    await user.click(screen.getByRole("button", { name: "Delete Time" }));
    expect(updateSensorDescription).toHaveBeenLastCalledWith("Time", "", "pw");
    expect(screen.queryByLabelText("Time description")).not.toBeInTheDocument();
  });

  it("shows save errors", async () => {
    const user = userEvent.setup();
    vi.mocked(updateSensorDescription).mockImplementation(async () => {
      throw new Error("Invalid upload password");
    });
    render(<SensorDescriptionsPage />);
    const row = (await screen.findByLabelText("Time description")).closest(
      "form",
    )!;
    await user.type(screen.getByLabelText("Upload password"), "bad");
    await user.type(within(row).getByLabelText("Time description"), "!");
    await user.click(within(row).getByRole("button", { name: "Save" }));

    expect(
      await screen.findByText("Time: Invalid upload password"),
    ).toBeInTheDocument();
  });
});
