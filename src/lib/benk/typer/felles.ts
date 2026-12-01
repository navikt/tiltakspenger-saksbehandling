import { Nullable } from '~/types/UtilTypes';
import { SakId } from '~/lib/sak/SakTyper';
import { IkkeSladdetVerdi, SladdbarVerdi } from '~/types/SladdetVerdi';
import { Saksnummer } from '~/lib/sak/Saksnummer';
import type { BenkSøknadsbehandling, BenkSøknadsbehandlingMedTilgang } from './søknader';
import type { BenkRevurdering, BenkRevurderingMedTilgang } from './revurderinger';
import type { BenkMeldekort, BenkMeldekortMedTilgang } from './meldekort';
import type { BenkKlagebehandling, BenkKlagebehandlingMedTilgang } from './klage';
import type { BenkTilbakekreving, BenkTilbakekrevingMedTilgang } from './tilbakekreving';
import { Dato, Tidspunkt } from '~/types/DatoTid';

/**
 * Delt status for behandlingstypene som går gjennom "vanlig" saksbehandlingsflyt
 * (søknader, revurderinger og meldekort). Klage og tilbakekreving har egne flyter
 * og egne statuser.
 */
export enum BenkBehandlingsstatus {
    UNDER_AUTOMATISK_BEHANDLING = 'UNDER_AUTOMATISK_BEHANDLING',
    KLAR_TIL_BEHANDLING = 'KLAR_TIL_BEHANDLING',
    UNDER_BEHANDLING = 'UNDER_BEHANDLING',
    KLAR_TIL_BESLUTNING = 'KLAR_TIL_BESLUTNING',
    UNDER_BESLUTNING = 'UNDER_BESLUTNING',
}

/**
 * Diskriminatoren backend setter på hver rad, slik at frontend kan mappe en rad
 * til riktig type uten å gjette på hvilke felter som finnes.
 * Meldekortfanens radtyper er egne verdier, så `type` alene sier nøyaktig hva raden er.
 */
export enum BenkBehandlingstype {
    SØKNADSBEHANDLING = 'SØKNADSBEHANDLING',
    REVURDERING = 'REVURDERING',
    MELDEKORTBEHANDLING = 'MELDEKORTBEHANDLING',
    INNSENDT_MELDEKORT = 'INNSENDT_MELDEKORT',
    KORRIGERT_MELDEKORT = 'KORRIGERT_MELDEKORT',
    /** Benken samler brukers ventende meldekort på én rad per sak, og raden kan ha både innsendte og korrigerte */
    INNSENDT_OG_KORRIGERT_MELDEKORT = 'INNSENDT_OG_KORRIGERT_MELDEKORT',
    /**
     * Midlertidig kategori for korrigeringer som feilaktig ble regnet som behandlet.
     * TODO: Fjernes når alle er kontrollert.
     */
    MELDEKORT_TIL_ETTERKONTROLL = 'MELDEKORT_TIL_ETTERKONTROLL',
    KLAGEBEHANDLING = 'KLAGEBEHANDLING',
    TILBAKEKREVING = 'TILBAKEKREVING',
}

export type BenkVentestatus = {
    erSattPåVent: boolean;
    begrunnelse: SladdbarVerdi<Nullable<string>>;
    frist: Nullable<Dato>;
    /** Tidspunktet en automatisk behandling på vent tas opp igjen. Er adskilt fra fristen. */
    venterTil: Nullable<Tidspunkt>;
};

export enum BenkTilgangsvurdering {
    HAR_TILGANG = 'HAR_TILGANG',
    HAR_IKKE_TILGANG = 'HAR_IKKE_TILGANG',
}

/**
 * Grunnene backend kan oppgi for en rad uten tilgang. Verdiene er benkens egen
 * kontrakt (`BenkTilgangsårsakDTO`), ikke Tilgangsmaskinens avvisningskoder.
 */
export enum BenkTilgangsårsak {
    STRENGT_FORTROLIG_ADRESSE = 'STRENGT_FORTROLIG_ADRESSE',
    STRENGT_FORTROLIG_UTLAND = 'STRENGT_FORTROLIG_UTLAND',
    FORTROLIG_ADRESSE = 'FORTROLIG_ADRESSE',
    SKJERMET = 'SKJERMET',
    HABILITET = 'HABILITET',
    VERGEMÅL = 'VERGEMÅL',
    GEOGRAFISK = 'GEOGRAFISK',
    UKJENT_BOSTED = 'UKJENT_BOSTED',
    PERSON_UTLAND = 'PERSON_UTLAND',
    AVDØD = 'AVDØD',
    /** Backend setter denne når Tilgangsmaskinen avviste med en kode vi ikke kjenner. */
    UKJENT = 'UKJENT',
    IKKE_SAKSBEHANDLER_ELLER_BESLUTTER = 'IKKE_SAKSBEHANDLER_ELLER_BESLUTTER',
}

export type BenkHarTilgang = {
    vurdering: BenkTilgangsvurdering.HAR_TILGANG;
    grunn: null;
};

export type BenkHarIkkeTilgang = {
    vurdering: BenkTilgangsvurdering.HAR_IKKE_TILGANG;
    grunn: {
        årsak: BenkTilgangsårsak;
        begrunnelse: string;
    };
};

export type BenkTilgang = BenkHarTilgang | BenkHarIkkeTilgang;

/**
 * For rader uten tilgang utledes markørene fra regelen Tilgangsmaskinen avviste tilgangen med.
 * Tilgangsmaskinen rapporterer den første regelen som avviser, så en person som både er skjermet
 * og har strengt fortrolig adresse får bare kode6.
 * For rader med tilgang er markørene bare satt når filteret på adressebeskyttelse og skjerming er
 * valgt, og kommer da fra PDL og skjermingsregisteret.
 */
export type BenkPersonmarkører = {
    skjermet: boolean;
    kode6: boolean;
    kode7: boolean;
};

export type BenkOppsummering = {
    antallMedTilgang: number;
    antallUtenTilgang: number;
    antallSkjermet: number;
    antallKode6: number;
    antallKode7: number;
};

export type BenkBehandlingBase<T = unknown> = T & {
    type: BenkBehandlingstype;
    id: string;
    sakId: SladdbarVerdi<SakId>;
    fnr: SladdbarVerdi<string>;
    saksnummer: SladdbarVerdi<Saksnummer>;
    startet: Tidspunkt;
    sistEndret: Tidspunkt;
    saksbehandler: Nullable<string>;
    beslutter: Nullable<string>;
    erUnderkjent: boolean;
    ventestatus: BenkVentestatus;
    tilgang: BenkTilgang;
    personmarkører: BenkPersonmarkører;
};

export type BenkBehandlingMedTilgangBase<T = unknown> = Omit<
    BenkBehandlingBase<T>,
    'sakId' | 'fnr' | 'saksnummer'
> & {
    sakId: IkkeSladdetVerdi<SakId>;
    fnr: IkkeSladdetVerdi<string>;
    saksnummer: IkkeSladdetVerdi<Saksnummer>;
    tilgang: BenkHarTilgang;
};

export type BenkBehandling =
    | BenkSøknadsbehandling
    | BenkRevurdering
    | BenkMeldekort
    | BenkKlagebehandling
    | BenkTilbakekreving;

export type BenkBehandlingMedTilgang =
    | BenkSøknadsbehandlingMedTilgang
    | BenkRevurderingMedTilgang
    | BenkMeldekortMedTilgang
    | BenkKlagebehandlingMedTilgang
    | BenkTilbakekrevingMedTilgang;

export enum BenkSorteringRetning {
    ASC = 'ASC',
    DESC = 'DESC',
}

export type BenkSortering<Kolonne extends string> = `${Kolonne},${BenkSorteringRetning}`;

/**
 * Kolonnene alle fanene kan sorteres på. Verdiene er sortKey-ene i kontrakten
 * med backend (se BenkSorteringKolonne der), og fanenes egne kolonner utvider denne.
 */
export const benkFellesKolonner = {
    fnr: 'fnr',
    status: 'status',
    sistEndret: 'sist_endret',
    saksbehandler: 'saksbehandler',
    ventestatusFrist: 'ventestatus_frist',
} as const;

export type BenkFellesKolonne = (typeof benkFellesKolonner)[keyof typeof benkFellesKolonner];

/**
 * Filter for én fane, løst typet. Alle felter er nullable - null betyr "ikke filtrert".
 */
export type BenkFilter = Record<string, string | boolean | null>;

/**
 * Filteret på adressebeskyttelse og skjerming. Null betyr alle personene.
 * Backend slår opp i PDL og skjermingsregisteret bare når filteret er valgt.
 */
export enum BenkBeskyttelse {
    ADRESSEBESKYTTET_ELLER_SKJERMET = 'ADRESSEBESKYTTET_ELLER_SKJERMET',
}

/** Det lokale filteret alle fanene har, også mine-fanen */
export type BenkBeskyttelsesfilter = {
    beskyttelse: Nullable<BenkBeskyttelse>;
};

/**
 * De globale filtrene alle fanene har, også mine-fanen. De beholdes på tvers av fanene
 * og tas i bruk med en gang, mens de lokale filtrene nullstilles ved bytte av fane.
 */
export type BenkGlobaltFilter = {
    /** Sendes ikke til backend, men erstatter saksbehandlerfilteret med den innloggede */
    kunTildeltMeg: boolean;
    skjulPåVent: boolean;
    skjulEgneTilBeslutning: boolean;
};

export const benkGlobaleFilterNøkler = [
    'kunTildeltMeg',
    'skjulPåVent',
    'skjulEgneTilBeslutning',
] as const satisfies ReadonlyArray<keyof BenkGlobaltFilter>;

/**
 * Body-en som postes til fanens rute under /benk. Fanen ligger i url-en,
 * så body-en inneholder kun sortering, fanens filtre og paginering.
 *
 * [side] er det 0-baserte sidetallet som skal hentes - sidestørrelsen er
 * fast i backend og returneres som `sideantall`.
 */
export type BenkRequestBody = {
    sortering: BenkSortering<string>;
    filters: BenkFilter;
    side: number;
};

/**
 * Respons for én fane i benken.
 *
 * [side] er siden som ble spurt om (0-basert) og [sideantall] den faste
 * sidestørrelsen - antall sider er `totalAntall / sideantall`, rundet opp.
 *
 * [oppsummering] teller radene på denne siden, med tilgang og markører.
 */
export type BenkOversikt<Behandling> = {
    behandlinger: Behandling[];
    totalAntall: number;
    totalAntallUfiltrert: number;
    oppsummering: BenkOppsummering;
    side: number;
    sideantall: number;
    /** Identene tildelt en rad i fanen, ufiltrert - valg i nedtrekkslisten for saksbehandler/beslutter */
    saksbehandlere: string[];
    besluttere: string[];
};

export enum BenkIkkeTildelt {
    IKKE_TILDELT = 'IKKE_TILDELT',
    IKKE_TILDELT_SAKSBEHANDLER = 'IKKE_TILDELT_SAKSBEHANDLER',
    IKKE_TILDELT_BESLUTTER = 'IKKE_TILDELT_BESLUTTER',
}

/** Ident backenden bruker som saksbehandler på automatisk behandlede behandlinger */
export const AUTOMATISK_SAKSBEHANDLER_IDENT = 'tp-sak';

export type BenkSaksbehandlerFilter = Nullable<string | BenkIkkeTildelt>;

/**
 * Antallet rader i en fane som venter på at noen tar dem, uten filter.
 * Rader på vent er ikke med, selv om de har status klar.
 */
export type BenkAntallKlar = {
    klarTilBehandling: number;
    klarTilBeslutning: number;
};
