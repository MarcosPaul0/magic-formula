import { Injectable } from '@nestjs/common';

import { otherFacade } from '../../../other/index.js';
import type { OtherProvider } from '../../application/ports/other-provider.port.js';

export const otherProvider: OtherProvider = { name: String(otherFacade) };
export const decorator = Injectable;
