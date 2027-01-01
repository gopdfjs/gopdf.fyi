import { render, screen, act } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { AuthProvider, useAuth } from "../AuthProvider";

function Probe() {
  const { user, login } = useAuth();
  return (
    <div>
      <span data-testid="user">{user?.email ?? "none"}</span>
      <button type="button" onClick={() => login("a@b.com", "pw", "Alice")}>
        login
      </button>
    </div>
  );
}

describe("AuthProvider", () => {
  it("login sets user in context", async () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    expect(screen.getByTestId("user")).toHaveTextContent("none");
    await act(async () => {
      screen.getByRole("button", { name: "login" }).click();
    });
    expect(screen.getByTestId("user")).toHaveTextContent("a@b.com");
  });
});
