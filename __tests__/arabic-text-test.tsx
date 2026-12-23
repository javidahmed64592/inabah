import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { ArabicText } from "@/components/arabic-text";
import sample from "@/content/samples/arabic-check.json";
import { arabicFontFamily } from "@/theme/fonts";

describe("<ArabicText />", () => {
  test("is right to left and right-aligned", async () => {
    await render(<ArabicText>{sample.text}</ArabicText>);

    const style = StyleSheet.flatten(screen.getByText(sample.text).props.style);
    expect(style.writingDirection).toBe("rtl");
    expect(style.textAlign).toBe("right");
  });

  test("is marked as Arabic for screen readers", async () => {
    await render(<ArabicText>{sample.text}</ArabicText>);

    expect(screen.getByText(sample.text).props.accessibilityLanguage).toBe(
      "ar",
    );
  });

  test("uses the Qur'anic font with room above and below for the marks", async () => {
    await render(<ArabicText size={30}>{sample.text}</ArabicText>);

    const style = StyleSheet.flatten(screen.getByText(sample.text).props.style);
    expect(style.fontFamily).toBe(arabicFontFamily);
    expect(style.fontSize).toBe(30);
    expect(style.lineHeight).toBeGreaterThanOrEqual(60);
  });

  test("leaves room above the first line and below the last", async () => {
    await render(<ArabicText size={30}>{sample.text}</ArabicText>);

    // Android cuts off marks outside the text's box, and gives the first and
    // last lines less room than the rest.
    const style = StyleSheet.flatten(screen.getByText(sample.text).props.style);
    expect(style.paddingVertical).toBeGreaterThanOrEqual(15);
  });

  test("grows with the system font size", async () => {
    await render(<ArabicText>{sample.text}</ArabicText>);

    expect(screen.getByText(sample.text).props.allowFontScaling).not.toBe(
      false,
    );
  });
});
