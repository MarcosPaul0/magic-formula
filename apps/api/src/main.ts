import 'reflect-metadata';

import { bootstrap } from './bootstrap.js';
import { loadAppConfig } from './config/app-config.js';

// API-11: env inválido lança aqui e o processo não sobe.
await bootstrap(loadAppConfig());
