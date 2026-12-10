import { Nullable } from '~/types/UtilTypes';
import { Periode } from '~/types/Periode';
import { SaksbehandlerBehandlingKommando } from '~/lib/behandling-felles/typer/BehandlingFelles';
import {
    BenkBehandlingBase,
    BenkBehandlingMedTilgangBase,
    BenkBehandlingsstatus,
    BenkBehandlingstype,
    BenkGlobaltFilter,
    BenkSaksbehandlerFilter,
    benkFellesKolonner,
    BenkBeskyttelsesfilter,
} from './felles';
import { MeldekortbehandlingId } from '~/lib/meldekort/typer/Meldekortbehandling';
import { Prioritering } from '~/lib/_felles/prioritering/prioriteringTyper';

/**
 * Kategoriene meldekort-fanen kan filtrere på, ut fra radens type.
 * Filteret finnes bare for å skille ut meldekortene til etterkontroll.
 * TODO: Fjernes sammen med MELDEKORT_TIL_ETTERKONTROLL.
 */
export enum BenkMeldekortKategori {
    MELDEKORT_OG_BEHANDLINGER = 'MELDEKORT_OG_BEHANDLINGER',
    MELDEKORT_TIL_ETTERKONTROLL = 'MELDEKORT_TIL_ETTERKONTROLL',
}

/**
 * Meldekort-fanen samler både meldekortbehandlinger startet av saksbehandler
 * og meldekort fra bruker som venter på behandling, med én rad per sak.
 * Radtypene er subsettet av BenkBehandlingstype som gjelder meldekort.
 */
export const benkMeldekortTyper = {
    MELDEKORTBEHANDLING: BenkBehandlingstype.MELDEKORTBEHANDLING,
    INNSENDT_MELDEKORT: BenkBehandlingstype.INNSENDT_MELDEKORT,
    KORRIGERT_MELDEKORT: BenkBehandlingstype.KORRIGERT_MELDEKORT,
    INNSENDT_OG_KORRIGERT_MELDEKORT: BenkBehandlingstype.INNSENDT_OG_KORRIGERT_MELDEKORT,
    MELDEKORT_TIL_ETTERKONTROLL: BenkBehandlingstype.MELDEKORT_TIL_ETTERKONTROLL,
} as const;

export type BenkMeldekortType = (typeof benkMeldekortTyper)[keyof typeof benkMeldekortTyper];

type BenkMeldekortProps = {
    type: BenkMeldekortType;
    id: MeldekortbehandlingId;
    status: BenkBehandlingsstatus;
    /**
     * Meldeperiodene raden dekker, i kronologisk rekkefølge.
     * For meldekort fra bruker er det alle meldeperiodene på saken med meldekort som venter på behandling.
     */
    meldeperioder: Periode[];
    /** Innsendte og korrigerte meldekort kan ikke prioriteres, og har alltid null */
    prioritering: Nullable<Prioritering>;
    /** Kun meldekortbehandlinger har kommandoer - innsendte/korrigerte meldekort er ikke behandlinger */
    gyldigeKommandoer: SaksbehandlerBehandlingKommando[];
};

export type BenkMeldekort = BenkBehandlingBase<BenkMeldekortProps>;
export type BenkMeldekortMedTilgang = BenkBehandlingMedTilgangBase<BenkMeldekortProps>;

export const BenkMeldekortKolonne = {
    ...benkFellesKolonner,
    type: 'type',
    /** Backend sorterer på tidligste meldeperiode - sortKey-en er fortsatt 'periode' der */
    meldeperioder: 'periode',
    beslutter: 'beslutter',
} as const;

export type BenkMeldekortKolonne = (typeof BenkMeldekortKolonne)[keyof typeof BenkMeldekortKolonne];

export type BenkMeldekortFilter = BenkGlobaltFilter &
    BenkBeskyttelsesfilter & {
        saksbehandler: BenkSaksbehandlerFilter;
        status: Nullable<BenkBehandlingsstatus>;
        kategori: Nullable<BenkMeldekortKategori>;
    };
