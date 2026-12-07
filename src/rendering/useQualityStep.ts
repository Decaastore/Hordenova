import { useSyncExternalStore } from "react";
import { qualityLevel, qualityStep, subscribeQuality, type QualityStep } from "./performanceProfile";

/** The battle's current quality step; re-renders when automatic quality steps down. */
export function useQualityStep(): QualityStep {
  useSyncExternalStore(subscribeQuality, qualityLevel, qualityLevel);
  return qualityStep();
}
