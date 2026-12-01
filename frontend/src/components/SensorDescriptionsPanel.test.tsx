import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateSensorDescription } from "../api/datasets";
import type { SchemaColumn } from "../types/dataset";
import { SensorDescriptionsPanel } from "./SensorDescriptionsPanel";

vi.mock("../api/datasets", () => ({ updateSensorDescription: vi.fn() }));

const columns: SchemaColumn[] = [
  { name: "Time", type: "numeric", sample_values: [], description: "Log time" },
  { name: "Analog Input #1", type: "numeric", sample_values: [] },
];

function Harness({ onSaved }: { onSaved: (n: string, d: string) => void }) {
  const [password, setPassword] = useState("");
  return (
    <SensorDescriptionsPanel
      columns={columns}
      password={password}
      onPasswordChange={setPassword}
      onSaved={onSaved}
    />
  );
}

describe("SensorDescriptionsPanel", () => {
  beforeEach(() => {
    vi.mocked(updateSensorDescription).mockReset();
  });

  it("needs a password, then saves a trimmed description", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    vi.mocked(updateSensorDescription).mockResolvedValue({
      name: "Analog Input #1",
      description: "Pedal",
    });
    render(<Harness onSaved={onSaved} />);
    expect(screen.getByText("1 missing")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Expand sensor descriptions" }),
    );
    await user.type(
      screen.getByLabelText("Analog Input #1 description"),
      "  Pedal ",
    );
    const save = screen.getAllByRole("button", { name: "Save" })[1];
    expect(save).toBeDisabled();

    await user.type(
      screen.getByLabelText("Sensor descriptions upload password"),
      "pw",
    );
    await user.click(save);

    expect(updateSensorDescription).toHaveBeenCalledWith(
      "Analog Input #1",
      "Pedal",
      "pw",
    );
    expect(onSaved).toHaveBeenCalledWith("Analog Input #1", "Pedal");
  });

  it("shows save errors", async () => {
    const user = userEvent.setup();
    vi.mocked(updateSensorDescription).mockImplementation(async () => {
      throw new Error("Invalid upload password");
    });
    render(<Harness onSaved={vi.fn()} />);
    await user.click(
      screen.getByRole("button", { name: "Expand sensor descriptions" }),
    );
    await user.type(
      screen.getByLabelText("Sensor descriptions upload password"),
      "bad",
    );
    await user.clear(screen.getByLabelText("Time description"));
    await user.click(screen.getAllByRole("button", { name: "Save" })[0]);

    expect(
      await screen.findByText("Time: Invalid upload password"),
    ).toBeInTheDocument();
  });
});
