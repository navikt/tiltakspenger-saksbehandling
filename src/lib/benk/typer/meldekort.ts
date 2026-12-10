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
 * Meldekort-fanen samler både meldekortbehandlinger startet av saksbehandler
 * og meldekort fra bruker som venter på behandling, med én rad per sak.
 * Radtypene er subsettet av BenkBehandlingstype som gjelder meldekort, og vises som radens kategori.
 */
export const benkMeldekortTyper = {
    MELDEKORTBEHANDLING: BenkBehandlingstype.MELDEKORTBEHANDLING,
    UBEHANDLET_MELDEKORT: BenkBehandlingstype.UBEHANDLET_MELDEKORT,
    MELDEKORT_TIL_ETTERKONTROLL: BenkBehandlingstype.MELDEKORT_TIL_ETTERKONTROLL,
} as const;

export type BenkMeldekortType = (typeof benkMeldekortTyper)[keyof typeof benkMeldekortTyper];

/**
 * Statusene en rad i meldekort-fanen kan ha.
 * Meldekort som behandles automatisk, vises aldri i benken.
 */
export const benkMeldekortStatuser = {
    KLAR_TIL_BEHANDLING: BenkBehandlingsstatus.KLAR_TIL_BEHANDLING,
    UNDER_BEHANDLING: BenkBehandlingsstatus.UNDER_BEHANDLING,
    KLAR_TIL_BESLUTNING: BenkBehandlingsstatus.KLAR_TIL_BESLUTNING,
    UNDER_BESLUTNING: BenkBehandlingsstatus.UNDER_BESLUTNING,
} as const;

export type BenkMeldekortStatus =
    (typeof benkMeldekortStatuser)[keyof typeof benkMeldekortStatuser];

/** Om meldeperiodene på en rad er første innsending eller korrigering, vist i type-kolonnen */
export enum BenkMeldekortInnsendingstype {
    FØRSTE_INNSENDING = 'FØRSTE_INNSENDING',
    KORRIGERING = 'KORRIGERING',
}

/**
 * Typene meldekort-fanen kan filtrere på.
 * En rad med både første innsendinger og korrigeringer vises for begge de to typene.
 * Rader til etterkontroll vises bare for sin egen type.
 */
export const benkMeldekortTypefilter = {
    ...BenkMeldekortInnsendingstype,
    // TODO: Midlertidig, fjernes når alle meldekortene til etterkontroll er kontrollert.
    MELDEKORT_TIL_ETTERKONTROLL: BenkBehandlingstype.MELDEKORT_TIL_ETTERKONTROLL,
} as const;

export type BenkMeldekortTypefilter =
    (typeof benkMeldekortTypefilter)[keyof typeof benkMeldekortTypefilter];

type BenkMeldekortProps = {
    type: BenkMeldekortType;
    id: MeldekortbehandlingId;
    status: BenkMeldekortStatus;
    /**
     * Antallet meldeperioder på raden som er første innsending.
     * For meldekort fra bruker er det meldeperiodene der bruker ikke har sendt inn før.
     * For meldekortbehandlinger er det meldeperiodene som behandles for første gang.
     */
    antallFørsteInnsendinger: number;
    /**
     * Antallet meldeperioder på raden som er korrigering.
     * For meldekort fra bruker er det meldeperiodene der bruker har sendt inn før.
     * For meldekortbehandlinger er det meldeperiodene som er behandlet før.
     */
    antallKorrigeringer: number;
    /**
     * Meldeperiodene raden dekker, i kronologisk rekkefølge.
     * For meldekort fra bruker er det alle meldeperiodene på saken med meldekort som venter på behandling.
     */
    meldeperioder: Periode[];
    /** null når raden ikke er prioritert */
    prioritering: Nullable<Prioritering>;
    /** Kun meldekortbehandlinger har kommandoer - ubehandlede meldekort er ikke behandlinger */
    gyldigeKommandoer: SaksbehandlerBehandlingKommando[];
};

export type BenkMeldekort = BenkBehandlingBase<BenkMeldekortProps>;
export type BenkMeldekortMedTilgang = BenkBehandlingMedTilgangBase<BenkMeldekortProps>;

export const BenkMeldekortKolonne = {
    ...benkFellesKolonner,
    type: 'type',
    innsendingstype: 'innsendingstype',
    /** Backend sorterer på tidligste meldeperiode - sortKey-en er fortsatt 'periode' der */
    meldeperioder: 'periode',
    beslutter: 'beslutter',
} as const;

export type BenkMeldekortKolonne = (typeof BenkMeldekortKolonne)[keyof typeof BenkMeldekortKolonne];

export type BenkMeldekortFilter = BenkGlobaltFilter &
    BenkBeskyttelsesfilter & {
        saksbehandler: BenkSaksbehandlerFilter;
        status: Nullable<BenkMeldekortStatus>;
        type: Nullable<BenkMeldekortTypefilter>;
    };
