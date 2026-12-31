import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";
import { useFreshNavigation } from "./useFreshNavigation";

const Wrapper = ({ children }: { children: ReactNode }) => <IntlWrapper locale="ar">{children}</IntlWrapper>;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useFreshNavigation", () => {
  it.each([
    ["/", "/ar"],
    ["/?deleted=1", "/ar/?deleted=1"],
    ["/dashboard/ascents", "/ar/dashboard/ascents"],
  ])("freshNavigation_%s_reloadsTheDocumentInTheCurrentLanguage", (path, target) => {
    const replace = vi.fn();
    vi.stubGlobal("location", { replace });
    const { result } = renderHook(() => useFreshNavigation(), { wrapper: Wrapper });

    result.current(path);

    expect(replace).toHaveBeenCalledWith(target);
  });
});
