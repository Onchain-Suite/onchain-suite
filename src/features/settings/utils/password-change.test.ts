import { describe, expect, it } from "vitest";

import {
  hasPasswordErrors,
  PasswordChangeError,
  validatePasswordChange,
} from "./password-change";

const draft = (
  over: Partial<Parameters<typeof validatePasswordChange>[0]>
) => ({
  currentPassword: "old-secret",
  newPassword: "new-secret-1",
  confirmPassword: "new-secret-1",
  ...over,
});

describe("validatePasswordChange", () => {
  it("accepts a valid change", () => {
    const errors = validatePasswordChange(draft({}));
    expect(errors).toEqual({});
    expect(hasPasswordErrors(errors)).toBe(false);
  });

  it("requires every field when empty", () => {
    const errors = validatePasswordChange({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    expect(errors.currentPassword).toBe("Enter your current password");
    expect(errors.newPassword).toBe("Enter a new password");
    expect(errors.confirmPassword).toBe("Confirm your new password");
    expect(hasPasswordErrors(errors)).toBe(true);
  });

  it("rejects a 7 character password and accepts 8", () => {
    const short = validatePasswordChange(
      draft({ newPassword: "abcdefg", confirmPassword: "abcdefg" })
    );
    expect(short.newPassword).toBe("Use at least 8 characters");
    const ok = validatePasswordChange(
      draft({ newPassword: "abcdefgh", confirmPassword: "abcdefgh" })
    );
    expect(ok).toEqual({});
  });

  it("flags a confirmation that does not match", () => {
    const errors = validatePasswordChange(
      draft({ confirmPassword: "new-secret-2" })
    );
    expect(errors).toEqual({ confirmPassword: "Passwords do not match" });
  });

  it("is case sensitive when matching", () => {
    const errors = validatePasswordChange(
      draft({ confirmPassword: "NEW-secret-1" })
    );
    expect(errors.confirmPassword).toBe("Passwords do not match");
  });

  it("flags a new password equal to the current one", () => {
    const errors = validatePasswordChange(
      draft({
        currentPassword: "same-secret-1",
        newPassword: "same-secret-1",
        confirmPassword: "same-secret-1",
      })
    );
    expect(errors).toEqual({
      newPassword: "Use a different password from your current one",
    });
  });

  it("rejects a whitespace-only new password", () => {
    const errors = validatePasswordChange(
      draft({ newPassword: "        ", confirmPassword: "        " })
    );
    expect(errors.newPassword).toBe("Password can't be only spaces");
  });

  it("does not trim: spaces count toward the length and make passwords differ", () => {
    expect(
      validatePasswordChange(
        draft({ newPassword: "abcdefg ", confirmPassword: "abcdefg " })
      )
    ).toEqual({});
    expect(
      validatePasswordChange(
        draft({
          currentPassword: "new-secret-1",
          newPassword: "new-secret-1 ",
          confirmPassword: "new-secret-1 ",
        })
      )
    ).toEqual({});
    expect(
      validatePasswordChange(draft({ confirmPassword: "new-secret-1 " }))
        .confirmPassword
    ).toBe("Passwords do not match");
  });
});

describe("PasswordChangeError", () => {
  it("carries the server message", () => {
    const error = new PasswordChangeError("Invalid password");
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("Invalid password");
  });
});
