import { Dato } from '~/types/DatoTid';
import { Reducer } from 'react';
import {
    ForlengetTiltaksdeltakelseDTO,
    RevurderingForlengelse,
    RevurderingResultat,
} from '~/lib/rammebehandling/typer/Revurdering';
import { ReducerSuperAction } from '~/types/ReducerAction';
import {
    InnvilgelseActions,
    InnvilgelseMedPerioderState,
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
    AntallDagerForPeriode,
    Innvilgelsesperioder,
} from '~/lib/rammebehandling/typer/Innvilgelsesperiode';
import {
    antallDagerForTiltakene,
    TiltakNøkkel,
    tilInnvilgelsesperioderSkjema,
    tilpassAntallDager,
} from '~/lib/rammebehandling/felles/innvilgelsesperiode/innvilgelseForTiltakUtils';
import { Nullable } from '~/types/UtilTypes';
import { hentRammevedtak } from '~/lib/sak/sakUtils';
import {
    BarnetilleggSkjemaState,
    lagBarnetilleggSkjemaState,
    tilpassBarnTilInnvilgelsesperiodene,
} from '~/lib/rammebehandling/felles/barnetillegg/utils/barnetilleggSkjemaUtils';
import { erDatoIPeriode, utvidPeriodisering } from '~/utils/periode';
import { leggTilDager, nesteDag } from '~/utils/date';
import dayjs from 'dayjs';
import { useRevurderingBehandling } from '~/lib/rammebehandling/context/BehandlingContext';

// Innvilgelsen holdes synkron med valgte tiltaksdeltakelser og til og med-datoene deres, slik at felles komponenter for barnetillegg,
// validering og forhåndsvisning kan gjenbrukes. Backend utleder selv innvilgelsesperiodene fra disse.
// Inntil minst ett valgt tiltak har en til og med-dato, er ingen tiltak valgt i innvilgelsen.
export type RevurderingForlengelseState = {
    resultat: RevurderingResultat.FORLENGELSE;
    forlengesFraOgMed: Dato;
    // Hvert valgt tiltak forlenges fra forlengesFraOgMed til sin egen til og med-dato, i samme rekkefølge som tiltaksdeltakelserSomKanForlenges.
    tiltaksdeltakelser: ForlengetTiltaksdeltakelseSkjema[];
    // Om saksbehandler har valgt barnetillegget selv.
    // Ellers utleder og lagrer backend barnetillegget fra vedtaket som forlenges hver gang behandlingen lagres.
    harEndretBarnetillegg: boolean;
    innvilgelse: InnvilgelseState;
};

export type ForlengetTiltaksdeltakelseSkjema = {
    internDeltakelseId: string;
    tilOgMed?: Dato;
};

type ForlengelseActions =
    | {
          type: 'velgForlengelseTiltaksdeltakelse';
          payload: {
              internDeltakelseId: string;
              valgt: boolean;
              behandling: RevurderingForlengelse;
              sak: SakProps;
          };
      }
    | {
          type: 'settForlengelseTilOgMed';
          payload: {
              internDeltakelseId: string;
              tilOgMed: Dato;
              behandling: RevurderingForlengelse;
              sak: SakProps;
          };
      }
    | {
          type: 'settForlengelseDelperiodeTilOgMed';
          payload: { index: number; tilOgMed: Dato };
      }
    | {
          type: 'leggTilForlengelseDelperiode';
          payload: Record<string, never>;
      }
    | {
          type: 'fjernForlengelseDelperiode';
          payload: { index: number };
      }
    | {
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
        case 'velgForlengelseTiltaksdeltakelse': {
            const { internDeltakelseId, valgt, behandling, sak } = action.payload;
            const andre = state.tiltaksdeltakelser.filter(
                (it) => it.internDeltakelseId !== internDeltakelseId,
            );

            return medTiltaksdeltakelser(
                state,
                valgt
                    ? sorterTiltaksdeltakelser([...andre, { internDeltakelseId }], behandling)
                    : andre,
                behandling,
                sak,
            );
        }

        case 'settForlengelseTilOgMed': {
            const { internDeltakelseId, tilOgMed, behandling, sak } = action.payload;

            if (
                !state.tiltaksdeltakelser.some((it) => it.internDeltakelseId === internDeltakelseId)
            ) {
                return state;
            }

            return medTiltaksdeltakelser(
                state,
                state.tiltaksdeltakelser.map((it) =>
                    it.internDeltakelseId === internDeltakelseId ? { ...it, tilOgMed } : it,
                ),
                behandling,
                sak,
            );
        }

        case 'settForlengelseDelperiodeTilOgMed': {
            const { index, tilOgMed } = action.payload;
            const { innvilgelse } = state;

            if (!innvilgelse.harValgtPeriode) {
                return state;
            }

            const delperioder = hentForlengelseAntallDager(innvilgelse);
            const delperiode = delperioder.at(index);
            const neste = delperioder.at(index + 1);

            // Den siste delperioden slutter når forlengelsen slutter, og endres med til og med-datoen for forlengelsen.
            if (
                !delperiode ||
                !neste ||
                tilOgMed < delperiode.periode.fraOgMed ||
                tilOgMed >= neste.periode.tilOgMed
            ) {
                return state;
            }

            return medDelperioder(
                state,
                delperioder
                    .with(index, { ...delperiode, periode: { ...delperiode.periode, tilOgMed } })
                    .with(index + 1, {
                        ...neste,
                        periode: { ...neste.periode, fraOgMed: nesteDag(tilOgMed) },
                    }),
            );
        }

        case 'leggTilForlengelseDelperiode': {
            const { innvilgelse } = state;

            if (!innvilgelse.harValgtPeriode) {
                return state;
            }

            // Den siste delperioden deles i to, og den nye delperioden får samme antall dager.
            const delperioder = hentForlengelseAntallDager(innvilgelse);
            const siste = delperioder.atNonNull(-1);
            const { fraOgMed, tilOgMed } = siste.periode;
            const antallDagerIPeriode = dayjs(tilOgMed).diff(fraOgMed, 'day') + 1;

            if (antallDagerIPeriode < 2) {
                return state;
            }

            const sisteDagIFørste = leggTilDager(fraOgMed, Math.floor(antallDagerIPeriode / 2) - 1);

            return medDelperioder(state, [
                ...delperioder.slice(0, -1),
                { ...siste, periode: { fraOgMed, tilOgMed: sisteDagIFørste } },
                { ...siste, periode: { fraOgMed: nesteDag(sisteDagIFørste), tilOgMed } },
            ]);
        }

        case 'fjernForlengelseDelperiode': {
            const { index } = action.payload;
            const { innvilgelse } = state;

            if (!innvilgelse.harValgtPeriode) {
                return state;
            }

            const delperioder = hentForlengelseAntallDager(innvilgelse);
            const fjernet = delperioder.at(index);

            if (!fjernet || delperioder.length < 2) {
                return state;
            }

            // Delperioden som fjernes, slås sammen med den foregående, eller med den neste hvis det er den første.
            const gjenværende = delperioder.toSpliced(index, 1);
            const utvidet =
                index === 0
                    ? gjenværende.with(0, {
                          ...gjenværende.atNonNull(0),
                          periode: {
                              ...gjenværende.atNonNull(0).periode,
                              fraOgMed: fjernet.periode.fraOgMed,
                          },
                      })
                    : gjenværende.with(index - 1, {
                          ...gjenværende.atNonNull(index - 1),
                          periode: {
                              ...gjenværende.atNonNull(index - 1).periode,
                              tilOgMed: fjernet.periode.tilOgMed,
                          },
                      });

            return medDelperioder(state, utvidet);
        }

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

        case 'velgTiltak':
        case 'oppdaterTiltakPeriode':
        case 'leggTilTiltakPeriode':
        case 'fjernTiltakPeriode': {
            throw Error(`Innvilgelsesperioden kan ikke endres direkte ved forlengelse`);
        }
    }

    throw Error(`Ugyldig action for forlengelse: ${action satisfies never}`);
};

export const forlengelseInitialState = (
    behandling: RevurderingForlengelse,
): RevurderingForlengelseState => {
    const { innvilgelsesperioder, forlengesFraOgMed, harEndretBarnetillegg } = behandling;

    if (!innvilgelsesperioder) {
        const { tiltaksdeltakelserSomKanForlenges } = behandling;

        return {
            resultat: RevurderingResultat.FORLENGELSE,
            forlengesFraOgMed,
            harEndretBarnetillegg,
            // Saksbehandler må velge selv når vedtaket kan forlenges for flere tiltak.
            tiltaksdeltakelser:
                tiltaksdeltakelserSomKanForlenges.length === 1
                    ? [{ internDeltakelseId: tiltaksdeltakelserSomKanForlenges[0] }]
                    : [],
            innvilgelse: ingenValgtPeriode,
        };
    }

    // Det lagrede barnetillegget er enten valgt av saksbehandler eller utledet av backend.
    const skjemaperioder = tilInnvilgelsesperioderSkjema(innvilgelsesperioder);

    return {
        resultat: RevurderingResultat.FORLENGELSE,
        forlengesFraOgMed,
        harEndretBarnetillegg,
        tiltaksdeltakelser: sorterTiltaksdeltakelser(
            hentLagredeTiltaksdeltakelser(innvilgelsesperioder),
            behandling,
        ),
        innvilgelse: {
            harValgtPeriode: true,
            innvilgelsesperioder: skjemaperioder,
            ...lagBarnetilleggSkjemaState(behandling, skjemaperioder),
        },
    };
};

const ingenValgtPeriode: InnvilgelseState = {
    harValgtPeriode: false,
    innvilgelsesperioder: { tiltak: [], antallDagerPerMeldeperiode: [] },
};

// Hvert tiltak i en forlengelse innvilges fra dagen etter vedtaket som forlenges slutter, til og med slutten av den siste perioden for tiltaket.
const hentLagredeTiltaksdeltakelser = (
    innvilgelsesperioder: Nullable<Innvilgelsesperioder>,
): ForlengetTiltaksdeltakelseDTO[] =>
    (innvilgelsesperioder?.tiltak ?? []).flatMap(({ internDeltakelseId, perioder }) => {
        const tilOgMed = perioder.at(-1)?.periode.tilOgMed;
        return tilOgMed ? [{ internDeltakelseId, tilOgMed }] : [];
    });

// Tiltakene holdes i samme rekkefølge som backend gir tiltaksdeltakelsene som kan forlenges, der den første bestemmer tiltakstypen i overlappende perioder.
const sorterTiltaksdeltakelser = <T extends ForlengetTiltaksdeltakelseSkjema>(
    tiltaksdeltakelser: T[],
    behandling: RevurderingForlengelse,
): T[] => {
    const rekkefølge = behandling.tiltaksdeltakelserSomKanForlenges;
    const indeks = ({ internDeltakelseId }: T) => {
        const i = rekkefølge.indexOf(internDeltakelseId);
        return i === -1 ? rekkefølge.length : i;
    };

    return tiltaksdeltakelser.toSorted((a, b) => indeks(a) - indeks(b));
};

const harTilOgMed = (
    tiltaksdeltakelse: ForlengetTiltaksdeltakelseSkjema,
): tiltaksdeltakelse is ForlengetTiltaksdeltakelseDTO => tiltaksdeltakelse.tilOgMed !== undefined;

// Tiltakene som forlenges, med til og med-datoen som er valgt for dem.
// Valgte tiltak uten til og med-dato er ikke med.
export const hentForlengedeTiltaksdeltakelser = (
    state: RevurderingForlengelseState,
): ForlengetTiltaksdeltakelseDTO[] => state.tiltaksdeltakelser.filter(harTilOgMed);

// Delperiodene med antall dager per meldeperiode dekker hele forlengelsen uten hull.
// Ved flere tiltak deles de opp der et tiltak slutter.
export const hentForlengelseAntallDager = (
    innvilgelse: InnvilgelseMedPerioderState,
): AntallDagerForPeriode[] => innvilgelse.innvilgelsesperioder.antallDagerPerMeldeperiode;

// Det lagrede barnetillegget gjelder bare så lenge verken tiltakene eller til og med-datoene er endret siden behandlingen ble lagret.
const erLagretMedSammePeriodeOgTiltak = (
    state: RevurderingForlengelseState,
    behandling: RevurderingForlengelse,
): boolean => {
    const lagret = hentLagredeTiltaksdeltakelser(behandling.innvilgelsesperioder);
    return (
        lagret.length > 0 &&
        state.tiltaksdeltakelser.length === lagret.length &&
        state.tiltaksdeltakelser.every((it) =>
            lagret.some(
                (l) => l.internDeltakelseId === it.internDeltakelseId && l.tilOgMed === it.tilOgMed,
            ),
        )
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
    erLagretMedSammePeriodeOgTiltak(state, behandling);

const medTiltaksdeltakelser = (
    state: RevurderingForlengelseState,
    tiltaksdeltakelser: ForlengetTiltaksdeltakelseSkjema[],
    behandling: RevurderingForlengelse,
    sak: SakProps,
): RevurderingForlengelseState => {
    const forlengede = tiltaksdeltakelser.filter(harTilOgMed);

    if (forlengede.length === 0) {
        return { ...state, tiltaksdeltakelser, innvilgelse: ingenValgtPeriode };
    }

    const forrige = state.innvilgelse;
    const forrigePerioder = forrige.innvilgelsesperioder;
    const standardAntallDager = (tiltak: TiltakNøkkel[]) =>
        hentAntallDagerPerMeldeperiode(
            tiltak.map((it) => it.internDeltakelseId),
            behandling,
            sak,
        );

    // Ved ett tiltak beholdes delperiodene saksbehandler har valgt for det, tilpasset den nye til og med-datoen.
    // Ellers deles forlengelsen opp der et tiltak slutter, og delperiodene beholder antall dager fra de forrige med de samme tiltakene.
    const ettTiltak = tiltaksdeltakelser.length === 1 ? forlengede.at(0) : undefined;
    const forrigeVarSammeTiltak =
        ettTiltak !== undefined &&
        forrige.harValgtPeriode &&
        forrigePerioder.tiltak.length === 1 &&
        forrigePerioder.tiltak[0].internDeltakelseId === ettTiltak.internDeltakelseId;
    const beholdteDelperioder =
        ettTiltak && forrigeVarSammeTiltak
            ? utvidPeriodisering(forrigePerioder.antallDagerPerMeldeperiode, {
                  fraOgMed: state.forlengesFraOgMed,
                  tilOgMed: ettTiltak.tilOgMed,
              })
            : [];
    const antallDager =
        beholdteDelperioder.length > 0
            ? beholdteDelperioder
            : tilpassAntallDager(
                  behandling,
                  forlengede.map(({ internDeltakelseId, tilOgMed }) => ({
                      internDeltakelseId,
                      erReversertOpphør: false,
                      perioder: [{ periode: { fraOgMed: state.forlengesFraOgMed, tilOgMed } }],
                  })),
                  forrigePerioder,
                  sak.kanSendeInnHelgForMeldekort,
                  undefined,
                  standardAntallDager,
              );
    const innvilgelsesperioder = tilInnvilgelsesperioder(forlengede, antallDager);

    // Barnetillegg saksbehandler har valgt, tilpasses den nye perioden.
    // Ellers tas det alltid utgangspunkt i det lagrede, slik at en periode som endres frem og tilbake ikke mister informasjon.
    const barnetillegg: BarnetilleggSkjemaState =
        state.harEndretBarnetillegg && forrige.harValgtPeriode
            ? {
                  harBarnetillegg: forrige.harBarnetillegg,
                  valgteBarn: tilpassBarnTilInnvilgelsesperiodene(
                      forrige.valgteBarn,
                      innvilgelsesperioder,
                  ),
                  manueltLagtTilBarn: forrige.manueltLagtTilBarn,
              }
            : lagBarnetilleggSkjemaState(behandling, innvilgelsesperioder);

    return {
        ...state,
        tiltaksdeltakelser,
        innvilgelse: { harValgtPeriode: true, innvilgelsesperioder, ...barnetillegg },
    };
};

// Hvert tiltak innvilges for delperiodene til og med sin til og med-dato, slik backend returnerer det.
const tilInnvilgelsesperioder = (
    tiltaksdeltakelser: ForlengetTiltaksdeltakelseDTO[],
    antallDagerPerMeldeperiode: AntallDagerForPeriode[],
): Innvilgelsesperioder => ({
    tiltak: tiltaksdeltakelser.map(({ internDeltakelseId, tilOgMed }) => ({
        internDeltakelseId,
        erReversertOpphør: false,
        perioder: antallDagerPerMeldeperiode
            .filter(({ periode }) => periode.tilOgMed <= tilOgMed)
            .map(({ periode }) => ({ periode })),
    })),
    antallDagerPerMeldeperiode,
});

// Delperiodene endres innenfor forlengelsen, så barnetillegget gjelder fortsatt for hele perioden.
const medDelperioder = (
    state: RevurderingForlengelseState,
    delperioder: AntallDagerForPeriode[],
): RevurderingForlengelseState => {
    const { innvilgelse } = state;
    const forlengede = hentForlengedeTiltaksdeltakelser(state);

    if (!innvilgelse.harValgtPeriode || forlengede.length === 0) {
        return state;
    }

    return {
        ...state,
        innvilgelse: {
            ...innvilgelse,
            innvilgelsesperioder: tilInnvilgelsesperioder(forlengede, delperioder),
        },
    };
};

// Antall dager forhåndsutfylles fra den siste perioden vedtaket som forlenges innvilget for tiltaksdeltakelsene.
// Antall dager er felles for tiltakene i en periode, så var tiltakene innvilget sammen med andre, eller ikke sammen, utledes det i stedet fra tiltaksdeltakelsene.
const hentAntallDagerPerMeldeperiode = (
    internDeltakelseIder: string[],
    behandling: RevurderingForlengelse,
    sak: SakProps,
): number => {
    const antallDagerForSistePeriode = (innvilgelsesperioder: Nullable<Innvilgelsesperioder>) => {
        const sisteDag = innvilgelsesperioder?.tiltak
            .filter((it) => internDeltakelseIder.includes(it.internDeltakelseId))
            .flatMap((it) => it.perioder.map(({ periode }) => periode.tilOgMed))
            .toSorted()
            .at(-1);

        if (!innvilgelsesperioder || !sisteDag) {
            return undefined;
        }

        const tiltakSisteDag = innvilgelsesperioder.tiltak
            .filter((it) => it.perioder.some(({ periode }) => erDatoIPeriode(sisteDag, periode)))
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
        ) ??
        antallDagerForTiltakene(
            behandling,
            internDeltakelseIder.map((internDeltakelseId) => ({
                internDeltakelseId,
                erReversertOpphør: false,
            })),
            sak.kanSendeInnHelgForMeldekort,
        )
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
