import { describe, expect, test } from '@jest/globals';
import { tilDato } from '~/types/DatoTid';
import {
    innvilgelsesperiode,
    innvilgelsesperioder,
    periode,
    revurderingForlengelse,
} from '~test/rammebehandling';
import {
    erLiktVedtaket,
    forlengerTiltakSomIkkeKanForlenges,
} from '~/lib/rammebehandling/revurdering/forlengelse/revurderingForlengelseValidering';

const KAN_FORLENGES = 'deltakelse_kan_forlenges';
const KAN_IKKE_FORLENGES = 'deltakelse_kan_ikke_forlenges';

// Deltakelsen som ikke kan forlenges, sluttet tidligere i vedtaket enn den andre.
const behandling = revurderingForlengelse({
    tiltaksdeltakelserIVedtaket: [
        {
            internDeltakelseId: KAN_FORLENGES,
            innvilgetIVedtaket: [periode('2025-01-01', '2025-03-31')],
            forlengesFraOgMed: tilDato('2025-04-01'),
            kanForlenges: true,
        },
        {
            internDeltakelseId: KAN_IKKE_FORLENGES,
            innvilgetIVedtaket: [periode('2025-01-01', '2025-02-28')],
            forlengesFraOgMed: tilDato('2025-03-01'),
            kanForlenges: false,
        },
    ],
});

describe('forlengerTiltakSomIkkeKanForlenges', () => {
    test('et tiltak som kan forlenges, gir ingen feil', () => {
        expect(
            forlengerTiltakSomIkkeKanForlenges(
                behandling,
                innvilgelsesperioder([
                    innvilgelsesperiode(periode('2025-03-01', '2025-05-31'), {
                        internDeltakelseId: KAN_FORLENGES,
                    }),
                ]),
            ),
        ).toBe(false);
    });

    test('et tiltak som ikke kan forlenges, kan videreføres fra vedtaket', () => {
        expect(
            forlengerTiltakSomIkkeKanForlenges(
                behandling,
                innvilgelsesperioder([
                    innvilgelsesperiode(periode('2025-02-01', '2025-02-28'), {
                        internDeltakelseId: KAN_IKKE_FORLENGES,
                    }),
                    innvilgelsesperiode(periode('2025-02-01', '2025-05-31'), {
                        internDeltakelseId: KAN_FORLENGES,
                    }),
                ]),
            ),
        ).toBe(false);
    });

    test('et tiltak som ikke kan forlenges, gir feil når det forlenges', () => {
        expect(
            forlengerTiltakSomIkkeKanForlenges(
                behandling,
                innvilgelsesperioder([
                    {
                        internDeltakelseId: KAN_IKKE_FORLENGES,
                        erReversertOpphør: false,
                        perioder: [
                            { periode: periode('2025-02-01', '2025-02-28') },
                            { periode: periode('2025-03-01', '2025-03-31') },
                        ],
                    },
                    innvilgelsesperiode(periode('2025-02-01', '2025-05-31'), {
                        internDeltakelseId: KAN_FORLENGES,
                    }),
                ]),
            ),
        ).toBe(true);
    });
});

describe('erLiktVedtaket', () => {
    const videreført = periode('2025-03-01', '2025-03-31');

    test('samme antall barn er likt, uavhengig av hvordan periodene er delt opp', () => {
        expect(
            erLiktVedtaket(
                [{ antallBarn: 1, periode: periode('2025-03-01', '2025-05-31') }],
                [
                    { antallBarn: 1, periode: periode('2025-01-01', '2025-03-14') },
                    { antallBarn: 1, periode: periode('2025-03-15', '2025-03-31') },
                ],
                videreført,
            ),
        ).toBe(true);
    });

    test('dager uten barnetillegg regnes som 0 barn', () => {
        expect(
            erLiktVedtaket(
                [],
                [{ antallBarn: 0, periode: periode('2025-01-01', '2025-03-31') }],
                videreført,
            ),
        ).toBe(true);
    });

    test('barn som faller bort i perioden i vedtaket, må falle bort samme dag', () => {
        const vedtaket = [
            { antallBarn: 2, periode: periode('2025-01-01', '2025-03-14') },
            { antallBarn: 1, periode: periode('2025-03-15', '2025-03-31') },
        ];

        expect(
            erLiktVedtaket(
                [{ antallBarn: 1, periode: periode('2025-03-01', '2025-05-31') }],
                vedtaket,
                videreført,
            ),
        ).toBe(false);
        expect(
            erLiktVedtaket(
                [
                    { antallBarn: 2, periode: periode('2025-03-01', '2025-03-15') },
                    { antallBarn: 1, periode: periode('2025-03-16', '2025-05-31') },
                ],
                vedtaket,
                videreført,
            ),
        ).toBe(false);
    });

    test('barnetillegget kan endres etter perioden', () => {
        expect(
            erLiktVedtaket(
                [
                    { antallBarn: 1, periode: periode('2025-03-01', '2025-03-31') },
                    { antallBarn: 2, periode: periode('2025-04-01', '2025-05-31') },
                ],
                [{ antallBarn: 1, periode: periode('2025-01-01', '2025-03-31') }],
                videreført,
            ),
        ).toBe(true);
    });
});
