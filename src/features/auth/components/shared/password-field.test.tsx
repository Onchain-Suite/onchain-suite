import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";

import { Form } from "@/components/ui/form";

import { PasswordField } from "./password-field";

function Harness() {
  const form = useForm<{ password: string }>({
    defaultValues: { password: "" },
  });
  return (
    <Form {...form}>
      <PasswordField
        control={form.control}
        name="password"
        label="Password"
        placeholder="Enter your password"
      />
    </Form>
  );
}

describe("PasswordField visibility toggle", () => {
  it("has an accessible name that tracks whether the password is shown", () => {
    render(<Harness />);

    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(
      screen.getByPlaceholderText("Enter your password").getAttribute("type")
    ).toBe("password");

    fireEvent.click(toggle);

    const pressed = screen.getByRole("button", { name: "Hide password" });
    expect(pressed.getAttribute("aria-pressed")).toBe("true");
    expect(
      screen.getByPlaceholderText("Enter your password").getAttribute("type")
    ).toBe("text");
  });
});
