import type {
  ExclusionEvidence,
  ExclusionReason,
} from '../../value-objects/exclusion-reason.vo.js';
import type { UniverseCandidate } from '../../value-objects/universe-candidate.vo.js';

/** patterns.md (Specification): uma regra do universo e o motivo de quem não a satisfaz. */
export interface EligibilitySpecification {
  readonly reason: ExclusionReason;
  isSatisfiedBy(candidate: UniverseCandidate): boolean;
  /** UNI-21: os valores que causaram a exclusão. */
  evidenceOf(candidate: UniverseCandidate): readonly ExclusionEvidence[];
}
