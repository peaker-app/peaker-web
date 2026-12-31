import { useLocale } from "next-intl";
import { useCallback } from "react";

export const useFreshNavigation = () => {
  const locale = useLocale();

  return useCallback(
    (path: string) => window.location.replace(`/${locale}${path === "/" ? "" : path}`),
    [locale],
  );
};
