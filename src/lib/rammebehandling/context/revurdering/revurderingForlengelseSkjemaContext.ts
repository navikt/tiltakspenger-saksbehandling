import { Dato } from '~/types/DatoTid';
import { Reducer } from 'react';
import {
    RevurderingForlengelse,
    RevurderingResultat,
} from '~/lib/rammebehandling/typer/Revurdering';
import { ReducerSuperAction } from '~/types/ReducerAction';
import {
    InnvilgelseActions,
    innvilgelseReducer,
    InnvilgelseState,
} from '~/lib/rammebehandling/context/innvilgelse/innvilgelseContext';
import {
    BehandlingSkjemaContextBase,
    useBehandlingSkjema,
    useBehandlingSkjemaDispatch,
} from '~/lib/rammebehandling/context/BehandlingSkjemaContext';
import { BehandlingSkjemaType } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import { SakProps } from '~/lib/sak/SakTyper';
import {
    InnvilgelseForTiltak,
    InnvilgelsesperiodeForTiltak,
    Innvilgelsesperioder,
} from '~/lib/rammebehandling/typer/Innvilgelsesperiode';
import {
    antallDagerForTiltakene,
    erSammeTiltak,
    hentForlengesFraOgMedForTiltak,
    hentTiltakSomKanVelges,
    sorterTiltak,
    TiltakNøkkel,
    tilInnvilgelsesperioderSkjema,
    tilpassAntallDager,
} from '~/lib/rammebehandling/felles/innvilgelsesperiode/innvilgelseForTiltakUtils';
import { StandardAntallDager } from '~/lib/rammebehandling/context/innvilgelse/slices/innvilgelsesperiodeContext';
import { Nullable } from '~/types/UtilTypes';
import { hentRammevedtak } from '~/lib/sak/sakUtils';
import {
    lagBarnetilleggSkjemaState,
    tilpassBarnTilInnvilgelsesperiodene,
} from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggSkjemaUtils';
import { Rammebehandling } from '~/lib/rammebehandling/typer/Rammebehandling';
import { datoMax, datoMin, forrigeDag, leggTilDager, nesteDag } from '~/utils/date';
import dayjs from 'dayjs';
import { Periode } from '~/types/Periode';
import {
    erDatoIPeriode,
    perioderErLike,
    slåSammenPerioder,
    sorterPeriodisering,
} from '~/utils/periode';
import { useRevurderingBehandling } from '~/lib/rammebehandling/context/BehandlingContext';

// Tiltakene og periodene velges som ved innvilgelse, men bare for tiltakene i vedtaket, og hvert av dem forlenges sammenhengende fra dagen det kan forlenges fra.
// forlengesFraOgMed er dagen etter vedtaket, og forlengelsen starter senest da.
export type RevurderingForlengelseState = {
    resultat: RevurderingResultat.FORLENGELSE;
    forlengesFraOgMed: Dato;
    // Om saksbehandler har valgt barnetillegget selv.
    // Ellers utleder og lagrer backend barnetillegget fra vedtaket som forlenges hver gang behandlingen lagres.
    harEndretBarnetillegg: boolean;
    innvilgelse: InnvilgelseState;
};

type ForlengelseActions = {
    type: 'settHarValgtBarnetillegg';
    payload: {
        harEndretBarnetillegg: boolean;
        behandling: RevurderingForlengelse;
    };
};

export type RevurderingForlengelseActions = ReducerSuperAction<
    ForlengelseActions | InnvilgelseActions,
    BehandlingSkjemaType.RevurderingForlengelse
>;

export const revurderingForlengelseReducer: Reducer<
    RevurderingForlengelseState,
    RevurderingForlengelseActions
> = (state, action) => {
    switch (action.type) {
        case 'settHarValgtBarnetillegg': {
            const { harEndretBarnetillegg, behandling } = action.payload;
            const { innvilgelse } = state;

            if (harEndretBarnetillegg || !innvilgelse.harValgtPeriode) {
                return { ...state, harEndretBarnetillegg };
            }

            return {
                ...state,
                harEndretBarnetillegg,
                innvilgelse: {
                    ...innvilgelse,
                    ...lagBarnetilleggSkjemaState(behandling, innvilgelse.innvilgelsesperioder),
                },
            };
        }

        case 'setHarSøktBarnetillegg':
        case 'velgBarnetilleggBarn':
        case 'settBarnetilleggPeriodevalg':
        case 'oppdaterBarnetilleggBarnPeriode':
        case 'leggTilBarnetilleggBarnPeriode':
        case 'fjernBarnetilleggBarnPeriode':
        case 'leggTilManueltBarnetilleggBarn':
        case 'fjernManueltBarnetilleggBarn': {
            return {
                ...state,
                harEndretBarnetillegg: true,
                innvilgelse: innvilgelseReducer(state.innvilgelse, action),
            };
        }

        case 'settAntallDager': {
            return { ...state, innvilgelse: innvilgelseReducer(state.innvilgelse, action) };
        }

        case 'velgTiltak': {
            // Et tiltak med bare videreførte perioder er ikke valgt, så de fjernes før tiltaket velges eller velges bort.
            const utenVidereførte = utenVidereførteTiltaksperioder(
                state.innvilgelse,
                tilForlengelse(action.payload.behandling),
            );

            return medVidereførtInnvilgelse(
                state,
                innvilgelseReducer(utenVidereførte, action),
                state.innvilgelse,
                action.payload,
            );
        }

        case 'leggTilTiltakPeriode': {
            const innvilgelse =
                medSistePeriodeDelt(state.innvilgelse, action.payload) ??
                innvilgelseReducer(state.innvilgelse, action);
            return medVidereførtInnvilgelse(state, innvilgelse, innvilgelse, action.payload);
        }

        // Indeksene til periodene inkluderer de videreførte periodene.
        case 'oppdaterTiltakPeriode':
        case 'fjernTiltakPeriode': {
            const innvilgelse = innvilgelseReducer(state.innvilgelse, action);
            return medVidereførtInnvilgelse(state, innvilgelse, innvilgelse, action.payload);
        }
    }

    throw Error(`Ugyldig action for forlengelse: ${action satisfies never}`);
};

export const forlengelseInitialState = (
    behandling: RevurderingForlengelse,
): RevurderingForlengelseState => {
    const { innvilgelsesperioder, forlengesFraOgMed, harEndretBarnetillegg } = behandling;

    const state: RevurderingForlengelseState = {
        resultat: RevurderingResultat.FORLENGELSE,
        forlengesFraOgMed,
        harEndretBarnetillegg,
        innvilgelse: utenPerioder,
    };

    if (!innvilgelsesperioder) {
        return state;
    }

    // Det lagrede barnetillegget er enten valgt av saksbehandler eller utledet av backend.
    const skjemaperioder = tilInnvilgelsesperioderSkjema(innvilgelsesperioder);
    const lagret: InnvilgelseState = {
        harValgtPeriode: true,
        innvilgelsesperioder: skjemaperioder,
        ...lagBarnetilleggSkjemaState(behandling, skjemaperioder),
    };

    // Lagrede perioder som går over dagen et tiltak kan forlenges fra, deles der, og beholder antall dager og barnetillegget.
    // Alle delperiodene finnes i de lagrede periodene, så antall dager forhåndsutfylles aldri.
    const { innvilgelse } = medVidereførtInnvilgelse(
        { ...state, harEndretBarnetillegg: true },
        lagret,
        lagret,
        { behandling, kanSendeInnHelgForMeldekort: false },
    );

    return { ...state, innvilgelse };
};

const utenPerioder: InnvilgelseState = {
    harValgtPeriode: false,
    innvilgelsesperioder: { tiltak: [], antallDagerPerMeldeperiode: [] },
};

const tilForlengelse = (behandling: Rammebehandling): RevurderingForlengelse => {
    if (behandling.resultat !== RevurderingResultat.FORLENGELSE) {
        throw Error(`Behandlingen er ikke en forlengelse: ${behandling.resultat}`);
    }
    return behandling;
};

/**
 * Periodene for hvert tiltak fra og med dagen det kan forlenges fra, uten periodene som videreføres fra vedtaket.
 * Et tiltak forlenges sammenhengende fra den dagen, så hver periode starter dagen etter den forrige, og bare til og med-datoene kan velges.
 * Flere perioder deler forlengelsen opp, slik at antall dager kan endres.
 */
const hentPerioderSomForlenges = (
    tiltak: InnvilgelseForTiltak[],
    behandling: RevurderingForlengelse,
): InnvilgelseForTiltak[] =>
    tiltak
        .map((it) => {
            const forlengesFraOgMed = hentForlengesFraOgMedForTiltak(behandling, it);

            if (!forlengesFraOgMed) {
                return it;
            }

            return {
                ...it,
                perioder: it.perioder
                    .toSorted(sorterPeriodisering())
                    .reduce<InnvilgelsesperiodeForTiltak[]>((acc, periode) => {
                        const forrige = acc.at(-1);
                        const fraOgMed = forrige
                            ? nesteDag(forrige.periode.tilOgMed)
                            : forlengesFraOgMed;

                        return periode.periode.tilOgMed >= fraOgMed
                            ? [
                                  ...acc,
                                  {
                                      ...periode,
                                      periode: { fraOgMed, tilOgMed: periode.periode.tilOgMed },
                                  },
                              ]
                            : acc;
                    }, []),
            };
        })
        .filter((it) => it.perioder.length > 0);

/**
 * Tiltaket forlenges ofte til deltakelsen slutter, så det er ingenting igjen å legge til etter den siste perioden.
 * Da deles den siste perioden i to i stedet, slik at antall dager kan endres for den siste delen.
 */
const medSistePeriodeDelt = (
    innvilgelse: InnvilgelseState,
    payload: {
        tiltak: TiltakNøkkel;
        behandling: Rammebehandling;
        vedtaksperiode?: Partial<Periode>;
    },
): InnvilgelseState | null => {
    if (!innvilgelse.harValgtPeriode) {
        return null;
    }

    const { tiltak, behandling, vedtaksperiode } = payload;
    const forlengesFraOgMed = hentForlengesFraOgMedForTiltak(behandling, tiltak);
    const perioder = innvilgelse.innvilgelsesperioder.tiltak.find((it) =>
        erSammeTiltak(it, tiltak),
    )?.perioder;
    const siste = perioder?.at(-1);
    const sisteInnvilgbare = hentTiltakSomKanVelges(behandling, [tiltak], vedtaksperiode)
        .find((it) => erSammeTiltak(it, tiltak))
        ?.innvilgbarePerioder.at(-1);

    if (
        !forlengesFraOgMed ||
        !perioder ||
        !siste ||
        !sisteInnvilgbare ||
        siste.periode.fraOgMed < forlengesFraOgMed ||
        siste.periode.fraOgMed === siste.periode.tilOgMed ||
        siste.periode.tilOgMed < sisteInnvilgbare.tilOgMed
    ) {
        return null;
    }

    const { fraOgMed, tilOgMed } = siste.periode;
    const antallDager = dayjs(tilOgMed).diff(fraOgMed, 'day') + 1;
    const førsteDelSlutter = leggTilDager(fraOgMed, Math.floor(antallDager / 2) - 1);

    return {
        ...innvilgelse,
        innvilgelsesperioder: {
            ...innvilgelse.innvilgelsesperioder,
            tiltak: innvilgelse.innvilgelsesperioder.tiltak.map((it) =>
                erSammeTiltak(it, tiltak)
                    ? {
                          ...it,
                          perioder: [
                              ...perioder.slice(0, -1),
                              { ...siste, periode: { fraOgMed, tilOgMed: førsteDelSlutter } },
                              { periode: { fraOgMed: nesteDag(førsteDelSlutter), tilOgMed } },
                          ],
                      }
                    : it,
            ),
        },
    };
};

const utenVidereførteTiltaksperioder = (
    innvilgelse: InnvilgelseState,
    behandling: RevurderingForlengelse,
): InnvilgelseState => {
    if (!innvilgelse.harValgtPeriode) {
        return innvilgelse;
    }

    const tiltak = hentPerioderSomForlenges(innvilgelse.innvilgelsesperioder.tiltak, behandling);

    return tiltak.length > 0
        ? {
              ...innvilgelse,
              innvilgelsesperioder: { ...innvilgelse.innvilgelsesperioder, tiltak },
          }
        : utenPerioder;
};

/**
 * Forlengelsen starter den første dagen et tiltak forlenges fra, og senest dagen etter vedtaket.
 * Starter den inne i vedtaket, videreføres tiltakene som er innvilget i vedtaket fra og med samme dag, og de periodene kan ikke endres.
 */
const medVidereførteTiltaksperioder = (
    tiltak: InnvilgelseForTiltak[],
    behandling: RevurderingForlengelse,
): InnvilgelseForTiltak[] => {
    const start = datoMin(
        behandling.forlengesFraOgMed,
        ...tiltak.flatMap((it) => it.perioder.map(({ periode }) => periode.fraOgMed)),
    );

    const videreførte: InnvilgelseForTiltak[] = behandling.tiltaksdeltakelserIVedtaket.map(
        ({ internDeltakelseId, innvilgetIVedtaket, forlengesFraOgMed }) => ({
            internDeltakelseId,
            erReversertOpphør: false,
            perioder: innvilgetIVedtaket
                .filter((it) => it.tilOgMed >= start && it.fraOgMed < forlengesFraOgMed)
                .map((it) => ({
                    periode: {
                        fraOgMed: datoMax(it.fraOgMed, start),
                        tilOgMed: datoMin(it.tilOgMed, forrigeDag(forlengesFraOgMed)),
                    },
                })),
        }),
    );

    const alle = [...videreførte, ...tiltak]
        .filter((it, index, array) => array.findIndex((a) => erSammeTiltak(a, it)) === index)
        .map((it) => ({
            ...it,
            perioder: [...videreførte, ...tiltak]
                .filter((annet) => erSammeTiltak(annet, it))
                .flatMap((annet) => annet.perioder),
        }))
        .filter((it) => it.perioder.length > 0);

    return sorterTiltak(alle, hentTiltakSomKanVelges(behandling, alle));
};

type NormaliseringPayload = {
    behandling: Rammebehandling;
    kanSendeInnHelgForMeldekort: boolean;
    standardAntallDager?: StandardAntallDager;
};

/**
 * Tiltakene etter en endring, med periodene som videreføres fra vedtaket, se medVidereførteTiltaksperioder.
 * Antall dager tilpasses [forrige], og barnetillegget tilpasses de nye periodene.
 */
const medVidereførtInnvilgelse = (
    state: RevurderingForlengelseState,
    innvilgelse: InnvilgelseState,
    forrige: InnvilgelseState,
    {
        behandling: rammebehandling,
        kanSendeInnHelgForMeldekort,
        standardAntallDager,
    }: NormaliseringPayload,
): RevurderingForlengelseState => {
    const behandling = tilForlengelse(rammebehandling);
    const somForlenges = utenVidereførteTiltaksperioder(innvilgelse, behandling);

    if (!somForlenges.harValgtPeriode) {
        return { ...state, innvilgelse: utenPerioder };
    }

    const tiltak = medVidereførteTiltaksperioder(
        somForlenges.innvilgelsesperioder.tiltak,
        behandling,
    );
    const innvilgelsesperioder: Innvilgelsesperioder = {
        tiltak,
        antallDagerPerMeldeperiode: tilpassAntallDager(
            behandling,
            tiltak,
            forrige.innvilgelsesperioder,
            kanSendeInnHelgForMeldekort,
            undefined,
            standardAntallDager,
        ),
    };

    // Barnetillegg saksbehandler har valgt, tilpasses de nye periodene.
    // Ellers tas det alltid utgangspunkt i det lagrede, slik at perioder som endres frem og tilbake ikke mister informasjon.
    return {
        ...state,
        innvilgelse: {
            ...somForlenges,
            innvilgelsesperioder,
            ...(state.harEndretBarnetillegg
                ? {
                      valgteBarn: tilpassBarnTilInnvilgelsesperiodene(
                          somForlenges.valgteBarn,
                          innvilgelsesperioder,
                      ),
                  }
                : lagBarnetilleggSkjemaState(behandling, innvilgelsesperioder)),
        },
    };
};

// Skjemaet deler en periode i den videreførte og den forlengede delen, mens backend kan ha lagret dem som én, så periodene sammenlignes sammenslått.
const harSammePerioder = (a: InnvilgelseForTiltak, b: InnvilgelseForTiltak): boolean => {
    if (!erSammeTiltak(a, b)) {
        return false;
    }

    const perioderA = slåSammenPerioder(a.perioder.map((it) => it.periode));
    const perioderB = slåSammenPerioder(b.perioder.map((it) => it.periode));

    return (
        perioderA.length === perioderB.length &&
        perioderA.every((it, index) => perioderErLike(it, perioderB.atNonNull(index)))
    );
};

// Det lagrede barnetillegget gjelder bare så lenge verken tiltakene eller periodene er endret siden behandlingen ble lagret.
const erLagretMedSammePerioder = (
    state: RevurderingForlengelseState,
    behandling: RevurderingForlengelse,
): boolean => {
    const lagret = behandling.innvilgelsesperioder?.tiltak ?? [];
    const valgt = state.innvilgelse.innvilgelsesperioder.tiltak;

    return (
        lagret.length > 0 &&
        valgt.length === lagret.length &&
        valgt.every((it) => lagret.some((l) => harSammePerioder(it, l)))
    );
};

// Sann når skjemaet viser barnetillegget backend utledet sist behandlingen ble lagret, og som videreføres hvis saksbehandler ikke endrer det.
// Var barnetillegget valgt av saksbehandler da behandlingen ble lagret, utleder backend det på nytt neste gang.
export const visesUtledetBarnetillegg = (
    state: RevurderingForlengelseState,
    behandling: RevurderingForlengelse,
): boolean =>
    !state.harEndretBarnetillegg &&
    !behandling.harEndretBarnetillegg &&
    erLagretMedSammePerioder(state, behandling);

// Antall dager forhåndsutfylles fra den siste perioden vedtaket som forlenges innvilget for tiltaksdeltakelsene.
// Antall dager er felles for tiltakene i en periode, så var tiltakene innvilget sammen med andre, eller ikke sammen, utledes det i stedet fra tiltaksdeltakelsene.
export const standardAntallDagerForForlengelse =
    (behandling: RevurderingForlengelse, sak: SakProps): StandardAntallDager =>
    (tiltak: TiltakNøkkel[]): number => {
        const internDeltakelseIder = tiltak.map((it) => it.internDeltakelseId);

        const antallDagerForSistePeriode = (
            innvilgelsesperioder: Nullable<Innvilgelsesperioder>,
        ) => {
            const sisteDag = innvilgelsesperioder?.tiltak
                .filter((it) => internDeltakelseIder.includes(it.internDeltakelseId))
                .flatMap((it) => it.perioder.map(({ periode }) => periode.tilOgMed))
                .toSorted()
                .at(-1);

            if (!innvilgelsesperioder || !sisteDag) {
                return undefined;
            }

            const tiltakSisteDag = innvilgelsesperioder.tiltak
                .filter((it) =>
                    it.perioder.some(({ periode }) => erDatoIPeriode(sisteDag, periode)),
                )
                .map((it) => it.internDeltakelseId);
            const erSammeTiltak =
                tiltakSisteDag.length === internDeltakelseIder.length &&
                internDeltakelseIder.every((it) => tiltakSisteDag.includes(it));

            return erSammeTiltak
                ? innvilgelsesperioder.antallDagerPerMeldeperiode.find((it) =>
                      erDatoIPeriode(sisteDag, it.periode),
                  )?.antallDagerPerMeldeperiode
                : undefined;
        };

        return (
            antallDagerForSistePeriode(
                hentRammevedtak(sak, behandling.forlengerRammevedtakId).innvilgelsesperioder,
            ) ?? antallDagerForTiltakene(behandling, tiltak, sak.kanSendeInnHelgForMeldekort)
        );
    };

export type RevurderingForlengelseContext =
    BehandlingSkjemaContextBase<RevurderingForlengelseState>;

export const useRevurderingForlengelseSkjema = (): RevurderingForlengelseContext => {
    const context = useBehandlingSkjema();

    if (context.resultat !== RevurderingResultat.FORLENGELSE) {
        throw Error(`Feil resultat for forlengelse context: ${context.resultat}`);
    }

    return context;
};

export const useRevurderingForlengelseSkjemaDispatch = () => {
    const dispatch = useBehandlingSkjemaDispatch();

    return (action: ForlengelseActions | InnvilgelseActions) =>
        dispatch({ ...action, superType: BehandlingSkjemaType.RevurderingForlengelse });
};

export const useForlengelseBehandling = (): RevurderingForlengelse => {
    const { behandling } = useRevurderingBehandling();

    if (behandling.resultat !== RevurderingResultat.FORLENGELSE) {
        throw Error(`Behandlingen er ikke en forlengelse: ${behandling.resultat}`);
    }

    return behandling;
};
