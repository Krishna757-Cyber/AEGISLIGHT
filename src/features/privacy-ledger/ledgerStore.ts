import type { InferenceSource, PrivacyLedgerEvent } from '../../types/aegis';

export interface LedgerMetricsSummary {
  charactersProcessedLocally: number;
  identifiersDetected: number;
  identifiersRedacted: number;
  redactedBytesApproved: number;
  cloudBytesTransmitted: number;
  cloudProcessingEvents: number;
  localOnlyEvents: number;
  lastInferenceSource: InferenceSource;
}

export function computeLedgerMetrics(events: PrivacyLedgerEvent[]): LedgerMetricsSummary {
  let charactersProcessedLocally = 0;
  let identifiersDetected = 0;
  let identifiersRedacted = 0;
  let redactedBytesApproved = 0;
  let cloudBytesTransmitted = 0;
  let cloudProcessingEvents = 0;
  let localOnlyEvents = 0;
  let lastInferenceSource: InferenceSource = 'LOCAL_DETERMINISTIC';

  for (const ev of events) {
    charactersProcessedLocally += ev.charactersProcessedLocally;
    identifiersDetected += ev.identifiersDetected;
    identifiersRedacted += ev.identifiersRedacted;
    redactedBytesApproved += ev.redactedBytesApproved;
    cloudBytesTransmitted += ev.cloudBytesTransmitted;
    if (ev.inferenceSource === 'IN_CLOUD') {
      cloudProcessingEvents += 1;
    } else {
      localOnlyEvents += 1;
    }
  }

  if (events.length > 0) {
    lastInferenceSource = events[0].inferenceSource;
  }

  return {
    charactersProcessedLocally,
    identifiersDetected,
    identifiersRedacted,
    redactedBytesApproved,
    cloudBytesTransmitted,
    cloudProcessingEvents,
    localOnlyEvents,
    lastInferenceSource,
  };
}
