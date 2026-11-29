-- CreateTable
CREATE TABLE "market_data_b3_holiday" (
    "date" TEXT NOT NULL PRIMARY KEY,
    "description" TEXT NOT NULL
);

-- HOL-01: feriados da B3 de 2026 e 2027 (spec da E4a); os que caem em fim de semana ficam fora.
INSERT INTO "market_data_b3_holiday" ("date", "description") VALUES
    ('2026-01-01', 'Confraternização Universal'),
    ('2026-02-16', 'Carnaval'),
    ('2026-02-17', 'Carnaval'),
    ('2026-04-03', 'Sexta-feira Santa'),
    ('2026-04-21', 'Tiradentes'),
    ('2026-05-01', 'Dia do Trabalho'),
    ('2026-06-04', 'Corpus Christi'),
    ('2026-09-07', 'Independência'),
    ('2026-10-12', 'Nossa Senhora Aparecida'),
    ('2026-11-02', 'Finados'),
    ('2026-11-20', 'Dia da Consciência Negra'),
    ('2026-12-24', 'Véspera de Natal (sem pregão)'),
    ('2026-12-25', 'Natal'),
    ('2026-12-31', 'Último dia do ano (sem pregão)'),
    ('2027-01-01', 'Confraternização Universal'),
    ('2027-02-08', 'Carnaval'),
    ('2027-02-09', 'Carnaval'),
    ('2027-03-26', 'Sexta-feira Santa'),
    ('2027-04-21', 'Tiradentes'),
    ('2027-05-27', 'Corpus Christi'),
    ('2027-09-07', 'Independência'),
    ('2027-10-12', 'Nossa Senhora Aparecida'),
    ('2027-11-02', 'Finados'),
    ('2027-11-15', 'Proclamação da República'),
    ('2027-12-24', 'Véspera de Natal (sem pregão)'),
    ('2027-12-31', 'Último dia do ano (sem pregão)');
