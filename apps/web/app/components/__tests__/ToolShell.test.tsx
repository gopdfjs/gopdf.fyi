import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import ToolShell from "../ToolShell";

describe("ToolShell", () => {
  it("renders title and description", () => {
    render(
      <ToolShell title="Test Title" description="Test Description">
        <div>Child Content</div>
      </ToolShell>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Test Title" })).toBeInTheDocument();
    expect(screen.getByText("Test Description")).toBeInTheDocument();
    expect(screen.getByText("Child Content")).toBeInTheDocument();
  });
});
