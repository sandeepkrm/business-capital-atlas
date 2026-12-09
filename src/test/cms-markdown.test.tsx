import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CmsExtraSections, Markdown } from "@/components/cms/PageBlocks";

describe("Additional section Markdown", () => {
  it("renders the same formatting as the main content", () => {
    render(
      <Markdown>
        {"## Section heading\n\n**Bold** copy with [a link](/contact).\n\n- First point\n- Second point"}
      </Markdown>,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Section heading" })).toBeInTheDocument();
    expect(screen.getByText("Bold").tagName).toBe("STRONG");
    expect(screen.getByRole("link", { name: "a link" })).toHaveAttribute("href", "/contact");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("adapts Markdown colours on a dark section background", () => {
    render(
      <CmsExtraSections
        sections={[
          {
            heading: "More detail",
            content: "## Sub heading\n\n- A point",
            background_color: "#101D35",
            image_position: "left",
          },
        ]}
      />,
    );

    const wrapper = screen.getByText("Sub heading").closest("[data-tone]");
    expect(wrapper).toHaveAttribute("data-tone", "dark");
    expect(screen.getByRole("heading", { level: 2, name: "More detail" })).toBeInTheDocument();
  });
});
