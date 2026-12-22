"use client";

import { useCallback, useState } from "react";

export interface Origin {
  latitude: number;
  longitude: number;
}

export type LocateStatus =
  | "idle"
  | "locating"
  | "denied"
  | "unsupported"
  | "located";

export const hasGeolocationPermission = async (): Promise<boolean> => {
  try {
    const permission = await navigator.permissions?.query({
      name: "geolocation",
    });

    return permission?.state === "granted";
  } catch {
    return false;
  }
};

export const useCurrentPosition = () => {
  const [status, setStatus] = useState<LocateStatus>("idle");

  const locate = useCallback((onLocated: (origin: Origin) => void) => {
    if (!navigator.geolocation) {
      setStatus("unsupported");
      return;
    }

    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setStatus("located");
        onLocated({ latitude: coords.latitude, longitude: coords.longitude });
      },
      () => setStatus("denied"),
    );
  }, []);

  return { status, locate };
};
