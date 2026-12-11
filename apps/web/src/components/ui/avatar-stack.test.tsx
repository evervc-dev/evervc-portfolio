import { render, screen } from "@testing-library/react";
import { AvatarStack, initials } from "./avatar-stack";

describe("AvatarStack", () => {
  it("calcula iniciales", () => {
    expect(initials("Spring Boot")).toBe("SB");
    expect(initials("Docker")).toBe("DO");
    expect(initials("Next.js")).toBe("NJ");
  });

  it("muestra +N cuando excede el máximo", () => {
    render(<AvatarStack items={["Java", "Spring", "Docker", "PostgreSQL", "Redis"]} max={3} />);
    expect(screen.getByText("+2")).toBeInTheDocument();
  });
});
