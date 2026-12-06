import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BehaviourDemo } from "@/behaviour/components/behaviour-demo/behaviour-demo.component";
import { renderWithProviders } from "@/test/render.utils";

/** Sets the page clock to `time` ms for the events that follow. */
function clockAt(time: number) {
  vi.spyOn(performance, "now").mockReturnValue(time);
}

/** Presses and releases keys in the field with the given (hold, gap) times in ms. */
function typeRhythm(
  field: HTMLElement,
  pairs: ReadonlyArray<readonly [hold: number, gap: number]>,
) {
  let time = 1000;
  pairs.forEach(([hold, gap], index) => {
    const code = `Key${String.fromCharCode(65 + (index % 26))}`;
    clockAt(time);
    fireEvent.keyDown(field, { code });
    clockAt(time + hold);
    fireEvent.keyUp(field, { code });
    time += hold + gap;
  });
}

/** A person: holds and gaps that vary. */
const HUMAN = [
  [92, 131],
  [104, 88],
  [117, 160],
  [85, 122],
  [99, 143],
  [111, 95],
  [128, 101],
  [90, 150],
  [107, 118],
  [96, 172],
  [115, 104],
  [88, 137],
] as const;

/** A script: instant keys with a fixed 50 ms delay. */
const SCRIPT = Array.from({ length: 12 }, () => [0, 50] as const);

const FIELD = { name: "Your typing" };

afterEach(() => {
  vi.restoreAllMocks();
});

describe("BehaviourDemo", () => {
  it("explains the demo and measures nothing before the visitor types or moves", () => {
    renderWithProviders(<BehaviourDemo />);

    const section = screen.getByRole("region", { name: "How you type and move" });
    expect(section).toHaveTextContent("never which keys you press");
    expect(screen.getByText("The quick brown fox jumps over the lazy dog.")).toBeInTheDocument();
    expect(screen.getByText("0 of 10 keystrokes measured")).toBeInTheDocument();
    expect(screen.getByText("Keep typing and moving to get a verdict")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Type it again" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Include in my copied report" })).not.toBeChecked();
  });

  it("shows a person's typing rhythm and calls it human", () => {
    renderWithProviders(<BehaviourDemo />);

    typeRhythm(screen.getByRole("textbox", FIELD), HUMAN);

    expect(screen.getByText("12 of 10 keystrokes measured")).toBeInTheDocument();
    expect(screen.getByText("Keys held")).toBeInTheDocument();
    expect(screen.getByText("Gap between keys")).toBeInTheDocument();
    expect(screen.getByText("Looks like a person")).toBeInTheDocument();
    expect(screen.getByText("Your key holds and gaps vary, as people's do.")).toBeInTheDocument();
  });

  it("spots instant keys with a fixed delay as automated, and says why", () => {
    renderWithProviders(<BehaviourDemo />);

    typeRhythm(screen.getByRole("textbox", FIELD), SCRIPT);

    expect(screen.getByText("Looks automated")).toBeInTheDocument();
    expect(
      screen.getByText("Keys are pressed and released in the same instant, as scripts do."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The gaps between keys are almost exactly the same: a fixed delay."),
    ).toBeInTheDocument();
  });

  it("compares a second attempt, which starts with an empty field", async () => {
    renderWithProviders(<BehaviourDemo />);
    await userEvent.type(screen.getByRole("textbox", FIELD), "the quick");
    typeRhythm(screen.getByRole("textbox", FIELD), HUMAN);

    await userEvent.click(screen.getByRole("button", { name: "Type it again" }));
    expect(screen.getByRole("textbox", FIELD)).toHaveValue("");
    typeRhythm(screen.getByRole("textbox", FIELD), HUMAN.slice(2));

    expect(screen.getByText(/Your two attempts are \d+ % alike/)).toBeInTheDocument();
  });

  it("spots scripted pointer jumps in the area", () => {
    clockAt(500);
    renderWithProviders(<BehaviourDemo />);
    const area = screen.getByText(/Move your mouse, pen or finger/).parentElement as HTMLElement;

    for (let step = 0; step < 25; step += 1) {
      fireEvent.pointerMove(area, { clientX: step * 10, clientY: step * 5 });
    }

    expect(screen.getByText("25 of 20 positions measured")).toBeInTheDocument();
    expect(screen.getByText("Looks automated")).toBeInTheDocument();
    expect(screen.getByText("The pointer jumps without any time passing.")).toBeInTheDocument();
    expect(screen.getByText("100 % of steps")).toBeInTheDocument();
  });

  it("lets the visitor include the result in the report and forget the input", async () => {
    const { behaviourStore } = renderWithProviders(<BehaviourDemo />);
    await userEvent.type(screen.getByRole("textbox", FIELD), "the quick");

    await userEvent.click(screen.getByRole("checkbox", { name: "Include in my copied report" }));
    expect(behaviourStore.getState().includeInReport).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Forget my input" }));

    expect(screen.getByText("0 of 10 keystrokes measured")).toBeInTheDocument();
    expect(screen.getByRole("textbox", FIELD)).toHaveValue("");
  });

  it("is translated", () => {
    renderWithProviders(<BehaviourDemo />, { language: "de" });

    expect(
      screen.getByRole("heading", { name: "Wie du tippst und dich bewegst" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Franz jagt im komplett verwahrlosten Taxi quer durch Bayern."),
    ).toBeInTheDocument();
  });
});
