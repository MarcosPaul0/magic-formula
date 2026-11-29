import type { TrancheStatus } from '../../domain/model/tranche.entity.js';
import type { PositionReadModel } from './position.read-model.js';
import type { RecommendationItemReadModel } from './recommendation-item.read-model.js';

/** REC-06, REC-08: decimais em `string`, sem arredondar; datas `AAAA-MM-DD`. */
export interface TrancheRecommendationReadModel {
  readonly snapshotId: string;
  readonly rankingAsOf: string;
  readonly recommendedAt: string;
  /** REC-13: "Gerar novamente" só enquanto nada foi comprado nem pulado. */
  readonly isLocked: boolean;
  readonly items: readonly RecommendationItemReadModel[];
  readonly total: string;
  /** REC-05: capital do lote − total. */
  readonly leftover: string;
}

export interface TrancheReadModel {
  readonly number: number;
  readonly size: number;
  readonly capital: string;
  readonly scheduledDate: string;
  readonly status: TrancheStatus;
  /** REC-12: hoje é anterior à data prevista do lote. */
  readonly isBeforeScheduledDate: boolean;
  readonly recommendation: TrancheRecommendationReadModel | undefined;
  /**
   * DEV-02: substituta oferecida para uma ação marcada "Não comprei" que ainda não foi
   * reposta; `substituteFor` diz qual.
   */
  readonly substituteOffer: RecommendationItemReadModel | undefined;
  /** Compras confirmadas do lote, inclusive as de fora da lista. */
  readonly positions: readonly PositionReadModel[];
}
