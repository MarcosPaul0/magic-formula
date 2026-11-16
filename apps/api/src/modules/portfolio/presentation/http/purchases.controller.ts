import { Body, Controller, HttpCode, HttpStatus, Param, Post, Put } from '@nestjs/common';

import {
  type EditPurchaseRequest,
  EditPurchaseRequestSchema,
  type NotBoughtResponse,
  type PositionDto,
  type RecommendationItemDto,
  TrancheNumberParamSchema,
  type TranchePurchaseRequest,
  TranchePurchaseRequestSchema,
} from '@mf/contracts';
import { Decimal, LocalDate } from '@mf/shared-kernel';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { ZodValidationPipe } from '../../../../shared/presentation/http/zod-validation.pipe.js';
import { AddOffListPurchaseUseCase } from '../../application/use-cases/add-off-list-purchase/add-off-list-purchase.use-case.js';
import type { PurchaseValues } from '../../application/use-cases/confirm-purchase/confirm-purchase.command.js';
import { ConfirmPurchaseUseCase } from '../../application/use-cases/confirm-purchase/confirm-purchase.use-case.js';
import { ConfirmTrancheAsSuggestedUseCase } from '../../application/use-cases/confirm-tranche-as-suggested/confirm-tranche-as-suggested.use-case.js';
import { EditPurchaseUseCase } from '../../application/use-cases/edit-purchase/edit-purchase.use-case.js';
import { MarkNotBoughtUseCase } from '../../application/use-cases/mark-not-bought/mark-not-bought.use-case.js';
import { UseSubstituteUseCase } from '../../application/use-cases/use-substitute/use-substitute.use-case.js';
import { toPositionDto } from './presenters/portfolio-plan.presenter.js';
import { toRecommendationItemDto } from './presenters/tranche.presenter.js';

const trancheNumberPipe = new ZodValidationPipe(TrancheNumberParamSchema);

function toPurchaseValues(body: EditPurchaseRequest): PurchaseValues {
  return {
    purchaseDate: resultToHttp(LocalDate.parse(body.purchaseDate)),
    quantity: body.quantity,
    averagePrice: resultToHttp(Decimal.fromString(body.averagePrice)),
    costs: resultToHttp(Decimal.fromString(body.costs)),
  };
}

/** RF-CAR-04 e RF-CAR-07: compras confirmadas e desvios do plano. */
@Controller('portfolio-plan')
export class PurchasesController {
  constructor(
    private readonly confirmPurchase: ConfirmPurchaseUseCase,
    private readonly addOffListPurchase: AddOffListPurchaseUseCase,
    private readonly confirmAsSuggested: ConfirmTrancheAsSuggestedUseCase,
    private readonly editPurchase: EditPurchaseUseCase,
    private readonly markNotBought: MarkNotBoughtUseCase,
    private readonly useSubstitute: UseSubstituteUseCase,
  ) {}

  /** BUY-01 e DEV-04: BUY-05 → 422, BUY-08 → 409, DEV-05 → 422. */
  @Post('tranches/:n/purchases')
  async purchase(
    @Param('n', trancheNumberPipe) trancheNumber: number,
    @Body(new ZodValidationPipe(TranchePurchaseRequestSchema)) body: TranchePurchaseRequest,
  ): Promise<PositionDto> {
    const command = { trancheNumber, ticker: body.ticker, ...toPurchaseValues(body) };
    const position = body.isOffList
      ? await this.addOffListPurchase.execute(command)
      : await this.confirmPurchase.execute(command);
    return toPositionDto(resultToHttp(position));
  }

  /** BUY-03: "Confirmar lote com os valores sugeridos". */
  @Post('tranches/:n/purchases/confirm-suggested')
  async confirmSuggested(
    @Param('n', trancheNumberPipe) trancheNumber: number,
  ): Promise<PositionDto[]> {
    const positions = resultToHttp(await this.confirmAsSuggested.execute({ trancheNumber }));
    return positions.map(toPositionDto);
  }

  /** BUY-04. */
  @Put('positions/:id')
  async edit(
    @Param('id') positionId: string,
    @Body(new ZodValidationPipe(EditPurchaseRequestSchema)) body: EditPurchaseRequest,
  ): Promise<PositionDto> {
    const position = await this.editPurchase.execute({ positionId, ...toPurchaseValues(body) });
    return toPositionDto(resultToHttp(position));
  }

  /** DEV-01, DEV-02: registra o desvio e oferece a substituta. */
  @Post('tranches/:n/items/:ticker/not-bought')
  @HttpCode(HttpStatus.OK)
  async notBought(
    @Param('n', trancheNumberPipe) trancheNumber: number,
    @Param('ticker') ticker: string,
  ): Promise<NotBoughtResponse> {
    const { substitute } = resultToHttp(
      await this.markNotBought.execute({ trancheNumber, ticker }),
    );
    return { substitute: substitute ? toRecommendationItemDto(substitute) : null };
  }

  /** DEV-03: a substituta entra na recomendação, aberta para confirmação. */
  @Post('tranches/:n/items/:ticker/substitute')
  async substitute(
    @Param('n', trancheNumberPipe) trancheNumber: number,
    @Param('ticker') skippedTicker: string,
  ): Promise<RecommendationItemDto> {
    const item = resultToHttp(await this.useSubstitute.execute({ trancheNumber, skippedTicker }));
    return toRecommendationItemDto(item);
  }
}
