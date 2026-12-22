import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hasGeolocationPermission, useCurrentPosition } from "./useCurrentPosition";

const stubNavigator = (key: "geolocation" | "permissions", value: unknown) => {
  Object.defineProperty(navigator, key, {
    value,
    configurable: true,
    writable: true,
  });
};

afterEach(() => {
  stubNavigator("geolocation", undefined);
  stubNavigator("permissions", undefined);
});

describe("useCurrentPosition", () => {
  it("useCurrentPosition_positionGranted_reportsItAndEndsLocated", () => {
    stubNavigator("geolocation", {
      getCurrentPosition: (success: PositionCallback) =>
        success({ coords: { latitude: 42.6, longitude: 0.6 } } as GeolocationPosition),
    });
    const onLocated = vi.fn();
    const { result } = renderHook(() => useCurrentPosition());

    act(() => result.current.locate(onLocated));

    expect(onLocated).toHaveBeenCalledWith({ latitude: 42.6, longitude: 0.6 });
    expect(result.current.status).toBe("located");
  });

  it("useCurrentPosition_positionRefused_endsDenied", () => {
    stubNavigator("geolocation", {
      getCurrentPosition: (_: PositionCallback, failure: PositionErrorCallback) =>
        failure({} as GeolocationPositionError),
    });
    const onLocated = vi.fn();
    const { result } = renderHook(() => useCurrentPosition());

    act(() => result.current.locate(onLocated));

    expect(onLocated).not.toHaveBeenCalled();
    expect(result.current.status).toBe("denied");
  });

  it("useCurrentPosition_noGeolocation_endsUnsupported", () => {
    const { result } = renderHook(() => useCurrentPosition());

    act(() => result.current.locate(vi.fn()));

    expect(result.current.status).toBe("unsupported");
  });
});

describe("hasGeolocationPermission", () => {
  it.each([
    ["granted", true],
    ["prompt", false],
    ["denied", false],
  ])("hasGeolocationPermission_%s_answers%s", async (state, expected) => {
    stubNavigator("permissions", { query: async () => ({ state }) });

    await expect(hasGeolocationPermission()).resolves.toBe(expected);
  });

  it("hasGeolocationPermission_noPermissionsApi_answersFalse", async () => {
    await expect(hasGeolocationPermission()).resolves.toBe(false);
  });

  it("hasGeolocationPermission_queryRejected_answersFalse", async () => {
    stubNavigator("permissions", {
      query: async () => {
        throw new TypeError("geolocation is not a valid permission name");
      },
    });

    await expect(hasGeolocationPermission()).resolves.toBe(false);
  });
});
