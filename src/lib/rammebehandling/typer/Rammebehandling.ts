import { ArenaTPVedtak } from './ArenaTPVedtak';
import { Dagpengeperiode } from './Dagpengeperiode';
import { Dagpengesøknad } from './Dagpengesøknad';
import { Periode } from '~/types/Periode';
import { BarnetilleggKandidatDTO } from '~/lib/rammebehandling/typer/Barnetillegg';
import {
    Revurdering,
    RevurderingForlengelse,
    RevurderingInnvilgelse,
    OmgjøringInnvilgelse,
    RevurderingResultat,
    OppdaterRevurderingDTO,
} from './Revurdering';
import {
    Søknadsbehandling,
    SøknadsbehandlingInnvilgelse,
    SøknadsbehandlingResultat,
    OppdaterSøknadsbehandlingDTO,
} from './Søknadsbehandling';
import {
    InnvilgbarPeriode,
    Tiltaksdeltakelse,
    TiltaksdeltakelseSomFratarRett,
} from './Tiltaksdeltakelse';
import {
    BehandlingUtbetalingProps,
    Utbetalingskontroll,
} from '~/lib/_felles/utbetaling/utbetalingTyper';
import { Nullable } from '~/types/UtilTypes';
import { SladdbarVerdi } from '~/types/SladdetVerdi';
import { Ytelse } from './Ytelse';
import { SakId } from '~/lib/sak/SakTyper';
import { Attestering } from '~/lib/behandling-felles/typer/Attestering';
import { Avbrutt } from '~/lib/behandling-felles/typer/Avbrutt';
import { VedtakId } from '~/lib/rammebehandling/typer/Rammevedtak';
import { KlageId } from '../../klage/typer/Klage';
import { VentestatusHendelse } from '~/lib/behandling-felles/typer/Ventestatus';
import { TilbakekrevingId } from '~/lib/tilbakekreving/typer/Tilbakekreving';
import { SaksbehandlerBehandlingKommando } from '~/lib/behandling-felles/typer/BehandlingFelles';
import { Saksnummer } from '~/lib/sak/Saksnummer';
import {
    OppdaterPrioriteringDTO,
    Prioritering,
} from '~/lib/_felles/prioritering/prioriteringTyper';
import { TidslinjeFørOgEtter } from '~/lib/_felles/tidslinjer/tidslinjeTyper';
import { Dato, Tidspunkt } from '~/types/DatoTid';
import { TiltakshistorikkForBehandling } from './Tiltakshistorikk';

export const RammebehandlingIdPrefix = 'beh_' as const;
export type RammebehandlingId = `${typeof RammebehandlingIdPrefix}${string}`;

export interface RammebehandlingBase {
    id: RammebehandlingId;
    type: Rammebehandlingstype;
    status: Rammebehandlingsstatus;
    resultat: RammebehandlingResultat;
    sakId: SakId;
    saksnummer: Saksnummer;
    rammevedtakId: Nullable<VedtakId>;
    saksbehandler: Nullable<string>;
    beslutter: Nullable<string>;
    saksopplysninger: Saksopplysninger;
    attesteringer: Attestering[];
    vedtaksperiode: Nullable<Periode>;
    fritekstTilVedtaksbrev: SladdbarVerdi<Nullable<string>>;
    begrunnelseVilkårsvurdering: SladdbarVerdi<Nullable<string>>;
    avbrutt: Nullable<Avbrutt>;
    opprettet: Tidspunkt;
    sistEndret: Tidspunkt;
    iverksattTidspunkt: Nullable<Tidspunkt>;
    ventestatus: VentestatusHendelse[];
    /** Tidspunktet en automatisk behandling på vent tas opp igjen. Er adskilt fra fristen i ventestatus. */
    venterTil: Nullable<Tidspunkt>;
    utbetaling: Nullable<BehandlingUtbetalingProps>;
    utbetalingskontroll: Nullable<Utbetalingskontroll>;
    klagebehandlingId: Nullable<KlageId>;
    tilbakekrevingId: Nullable<TilbakekrevingId>;
    skalSendeVedtaksbrev: boolean;
    skalJournalføreNotat: SkalJournalføreNotat;
    beslutterEndringer: RammebehandlingBeslutterEndringer;
    /** Prioriterte behandlinger ligger alltid øverst i benken. */
    prioritering: Nullable<Prioritering>;
    gyldigeKommandoer: SaksbehandlerBehandlingKommando[];
    /** Hvorfor en automatisk behandling ble overlatt til en saksbehandler. */
    manueltBehandlesGrunner: ManueltBehandlesGrunn[];
    /** Null dersom behandlingen er avbrutt eller mangler vedtaksperiode. */
    tidslinjeFørOgEtter: Nullable<TidslinjeFørOgEtter>;
    tiltakshistorikk: TiltakshistorikkForBehandling;
    innvilgbarePerioder: InnvilgbarPeriode[];
    /** Barna saksbehandler kan velge å gi barnetillegg for, sortert med eldste først. */
    barnetilleggKandidater: BarnetilleggKandidatDTO[];
}

export type Rammebehandling = Søknadsbehandling | Revurdering;

export type SkalJournalføreNotat = {
    vilkårsvurdering: boolean;
    barnetillegg: boolean;
};

export type RammebehandlingResultat = SøknadsbehandlingResultat | RevurderingResultat;

export enum Rammebehandlingstype {
    SØKNADSBEHANDLING = 'SØKNADSBEHANDLING',
    REVURDERING = 'REVURDERING',
}

export enum Rammebehandlingsstatus {
    UNDER_AUTOMATISK_BEHANDLING = 'UNDER_AUTOMATISK_BEHANDLING',
    KLAR_TIL_BEHANDLING = 'KLAR_TIL_BEHANDLING',
    UNDER_BEHANDLING = 'UNDER_BEHANDLING',
    KLAR_TIL_BESLUTNING = 'KLAR_TIL_BESLUTNING',
    UNDER_BESLUTNING = 'UNDER_BESLUTNING',
    VEDTATT = 'VEDTATT',
    AVBRUTT = 'AVBRUTT',
}

export enum ManueltBehandlesGrunn {
    SOKNAD_HAR_ANDRE_YTELSER = 'SOKNAD_HAR_ANDRE_YTELSER',
    SOKNAD_HAR_LAGT_TIL_BARN_MANUELT = 'SOKNAD_HAR_LAGT_TIL_BARN_MANUELT',
    SOKNAD_BARN_UTENFOR_EOS = 'SOKNAD_BARN_UTENFOR_EOS',
    SOKNAD_BARN_FYLLER_16_I_SOKNADSPERIODEN = 'SOKNAD_BARN_FYLLER_16_I_SOKNADSPERIODEN',
    SOKNAD_BARN_FODT_I_SOKNADSPERIODEN = 'SOKNAD_BARN_FODT_I_SOKNADSPERIODEN',
    SOKNAD_HAR_KVP = 'SOKNAD_HAR_KVP',
    SOKNAD_INTRO = 'SOKNAD_INTRO',
    SOKNAD_INSTITUSJONSOPPHOLD = 'SOKNAD_INSTITUSJONSOPPHOLD',
    SOKNAD_FOR_MANGE_BARN = 'SOKNAD_FOR_MANGE_BARN',

    SAKSOPPLYSNING_FANT_IKKE_TILTAK = 'SAKSOPPLYSNING_FANT_IKKE_TILTAK',
    SAKSOPPLYSNING_TILTAK_MANGLER_PERIODE = 'SAKSOPPLYSNING_TILTAK_MANGLER_PERIODE',
    SAKSOPPLYSNING_TILTAK_MANGLER_DELTAKELSESMENGDE = 'SAKSOPPLYSNING_TILTAK_MANGLER_DELTAKELSESMENGDE',
    SAKSOPPLYSNING_TILTAK_MER_ENN_FEM_DAGER_PER_UKE = 'SAKSOPPLYSNING_TILTAK_MER_ENN_FEM_DAGER_PER_UKE',
    SAKSOPPLYSNING_DELTIDSTILTAK_UTEN_DAGER_PER_UKE = 'SAKSOPPLYSNING_DELTIDSTILTAK_UTEN_DAGER_PER_UKE',
    SAKSOPPLYSNING_OVERLAPPENDE_TILTAK = 'SAKSOPPLYSNING_OVERLAPPENDE_TILTAK',
    SAKSOPPLYSNING_MINDRE_ENN_14_DAGER_MELLOM_TILTAK_OG_SOKNAD = 'SAKSOPPLYSNING_MINDRE_ENN_14_DAGER_MELLOM_TILTAK_OG_SOKNAD',
    SAKSOPPLYSNING_HAR_LONNSTILSKUDD = 'SAKSOPPLYSNING_HAR_LONNSTILSKUDD',
    SAKSOPPLYSNING_HAR_TILTAK_SOM_FRATAR_RETT = 'SAKSOPPLYSNING_HAR_TILTAK_SOM_FRATAR_RETT',
    SAKSOPPLYSNING_ULIK_TILTAKSPERIODE = 'SAKSOPPLYSNING_ULIK_TILTAKSPERIODE',
    SAKSOPPLYSNING_HAR_IKKE_DELTATT_PA_TILTAK = 'SAKSOPPLYSNING_HAR_IKKE_DELTATT_PA_TILTAK',
    SAKSOPPLYSNING_ANDRE_YTELSER = 'SAKSOPPLYSNING_ANDRE_YTELSER',
    SAKSOPPLYSNING_VEDTAK_I_ARENA = 'SAKSOPPLYSNING_VEDTAK_I_ARENA',
    SAKSOPPLYSNING_DAGPENGER = 'SAKSOPPLYSNING_DAGPENGER',
    SAKSOPPLYSNING_MANGLER_FULLSTENDIG_PERIODE = 'SAKSOPPLYSNING_MANGLER_FULLSTENDIG_PERIODE',

    STANS_FANT_IKKE_TILTAKSDELTAKELSE = 'STANS_FANT_IKKE_TILTAKSDELTAKELSE',
    STANS_DELTAKELSEN_ER_IKKE_AVSLUTTET = 'STANS_DELTAKELSEN_ER_IKKE_AVSLUTTET',
    STANS_DELTAKELSEN_MANGLER_SLUTTDATO = 'STANS_DELTAKELSEN_MANGLER_SLUTTDATO',
    STANS_SLUTTDATO_ER_IKKE_PASSERT = 'STANS_SLUTTDATO_ER_IKKE_PASSERT',
    STANS_INGEN_INNVILGEDE_DAGER_ETTER_SLUTTDATO = 'STANS_INGEN_INNVILGEDE_DAGER_ETTER_SLUTTDATO',
    STANS_INGEN_INNVILGEDE_DAGER_ETTER_SISTE_UTBETALING = 'STANS_INGEN_INNVILGEDE_DAGER_ETTER_SISTE_UTBETALING',
    STANS_ANDRE_DELTAKELSER_INNVILGET_ETTER_SLUTTDATO = 'STANS_ANDRE_DELTAKELSER_INNVILGET_ETTER_SLUTTDATO',
    STANS_REVERSERT_OPPHOR_ETTER_SLUTTDATO = 'STANS_REVERSERT_OPPHOR_ETTER_SLUTTDATO',
    STANS_UTBETALING_SIMULERING_MANGLER = 'STANS_UTBETALING_SIMULERING_MANGLER',
    STANS_UTBETALING_STOTTER_IKKE_FEILUTBETALING = 'STANS_UTBETALING_STOTTER_IKKE_FEILUTBETALING',
    STANS_UTBETALING_STOTTER_IKKE_JUSTERING = 'STANS_UTBETALING_STOTTER_IKKE_JUSTERING',
    STANS_UTBETALING_KONTROLLSIMULERING_HAR_ENDRINGER = 'STANS_UTBETALING_KONTROLLSIMULERING_HAR_ENDRINGER',
    STANS_KAN_IKKE_FYLLES_UT = 'STANS_KAN_IKKE_FYLLES_UT',
    STANS_UGYLDIGE_MELDEPERIODER_FOR_HELG = 'STANS_UGYLDIGE_MELDEPERIODER_FOR_HELG',
    STANS_KAN_IKKE_SENDES_TIL_BESLUTNING = 'STANS_KAN_IKKE_SENDES_TIL_BESLUTNING',

    FORLENGELSE_FANT_IKKE_GJELDENDE_VEDTAK = 'FORLENGELSE_FANT_IKKE_GJELDENDE_VEDTAK',
    FORLENGELSE_VEDTAKET_ER_STANSET_ELLER_OPPHORT = 'FORLENGELSE_VEDTAKET_ER_STANSET_ELLER_OPPHORT',
    FORLENGELSE_INNVILGELSEN_SLUTTER_FOR_DELTAKELSEN = 'FORLENGELSE_INNVILGELSEN_SLUTTER_FOR_DELTAKELSEN',
    FORLENGELSE_FANT_IKKE_TILTAKSDELTAKELSE = 'FORLENGELSE_FANT_IKKE_TILTAKSDELTAKELSE',
    FORLENGELSE_DELTAKELSEN_HAR_UGYLDIG_STATUS = 'FORLENGELSE_DELTAKELSEN_HAR_UGYLDIG_STATUS',
    FORLENGELSE_TILTAKET_GIR_IKKE_RETT = 'FORLENGELSE_TILTAKET_GIR_IKKE_RETT',
    FORLENGELSE_DELTAKELSEN_MANGLER_SLUTTDATO = 'FORLENGELSE_DELTAKELSEN_MANGLER_SLUTTDATO',
    FORLENGELSE_SLUTTDATO_ER_IKKE_ETTER_INNVILGELSEN = 'FORLENGELSE_SLUTTDATO_ER_IKKE_ETTER_INNVILGELSEN',
    FORLENGELSE_ENDRET_STARTDATO = 'FORLENGELSE_ENDRET_STARTDATO',
    FORLENGELSE_ENDRET_DELTAKELSESMENGDE = 'FORLENGELSE_ENDRET_DELTAKELSESMENGDE',
    FORLENGELSE_KAN_IKKE_UTLEDE_BARNETILLEGG = 'FORLENGELSE_KAN_IKKE_UTLEDE_BARNETILLEGG',
    FORLENGELSE_OVERLAPPER_ANDRE_VEDTAK = 'FORLENGELSE_OVERLAPPER_ANDRE_VEDTAK',
    FORLENGELSE_OVERLAPPENDE_TILTAK = 'FORLENGELSE_OVERLAPPENDE_TILTAK',
    FORLENGELSE_FLERE_TILTAK_I_GJELDENDE_VEDTAK = 'FORLENGELSE_FLERE_TILTAK_I_GJELDENDE_VEDTAK',
    FORLENGELSE_ANDRE_YTELSER = 'FORLENGELSE_ANDRE_YTELSER',
    FORLENGELSE_VEDTAK_I_ARENA = 'FORLENGELSE_VEDTAK_I_ARENA',
    FORLENGELSE_DAGPENGER = 'FORLENGELSE_DAGPENGER',
    FORLENGELSE_UTBETALING_SIMULERING_MANGLER = 'FORLENGELSE_UTBETALING_SIMULERING_MANGLER',
    FORLENGELSE_UTBETALING_STOTTER_IKKE_FEILUTBETALING = 'FORLENGELSE_UTBETALING_STOTTER_IKKE_FEILUTBETALING',
    FORLENGELSE_UTBETALING_STOTTER_IKKE_JUSTERING = 'FORLENGELSE_UTBETALING_STOTTER_IKKE_JUSTERING',
    FORLENGELSE_UTBETALING_KONTROLLSIMULERING_HAR_ENDRINGER = 'FORLENGELSE_UTBETALING_KONTROLLSIMULERING_HAR_ENDRINGER',
    FORLENGELSE_KAN_IKKE_FYLLES_UT = 'FORLENGELSE_KAN_IKKE_FYLLES_UT',
    FORLENGELSE_UGYLDIGE_MELDEPERIODER_FOR_HELG = 'FORLENGELSE_UGYLDIGE_MELDEPERIODER_FOR_HELG',
    FORLENGELSE_KAN_IKKE_SENDES_TIL_BESLUTNING = 'FORLENGELSE_KAN_IKKE_SENDES_TIL_BESLUTNING',

    OMGJORING_DELTAKELSEN_ER_IKKE_INNVILGET = 'OMGJORING_DELTAKELSEN_ER_IKKE_INNVILGET',
    OMGJORING_OMGJOR_DELER_AV_VEDTAK = 'OMGJORING_OMGJOR_DELER_AV_VEDTAK',
    OMGJORING_VEDTAKSPERIODEN_HAR_DAGER_UTEN_VEDTAK = 'OMGJORING_VEDTAKSPERIODEN_HAR_DAGER_UTEN_VEDTAK',
    OMGJORING_FANT_IKKE_TILTAKSDELTAKELSE = 'OMGJORING_FANT_IKKE_TILTAKSDELTAKELSE',
    OMGJORING_DELTAKELSEN_HAR_IKKE_STATUS_DELTAR = 'OMGJORING_DELTAKELSEN_HAR_IKKE_STATUS_DELTAR',
    OMGJORING_TILTAKET_GIR_IKKE_RETT = 'OMGJORING_TILTAKET_GIR_IKKE_RETT',
    OMGJORING_DELTAKELSEN_MANGLER_SLUTTDATO = 'OMGJORING_DELTAKELSEN_MANGLER_SLUTTDATO',
    OMGJORING_SLUTTDATO_ER_IKKE_FOR_INNVILGELSEN_SLUTTER = 'OMGJORING_SLUTTDATO_ER_IKKE_FOR_INNVILGELSEN_SLUTTER',
    OMGJORING_SLUTTDATO_ER_IKKE_INNVILGET = 'OMGJORING_SLUTTDATO_ER_IKKE_INNVILGET',
    OMGJORING_ENDRET_STARTDATO = 'OMGJORING_ENDRET_STARTDATO',
    OMGJORING_ENDRET_DELTAKELSESMENGDE = 'OMGJORING_ENDRET_DELTAKELSESMENGDE',
    OMGJORING_ANDRE_ENDRINGER_I_TILTAKSDELTAKELSENE = 'OMGJORING_ANDRE_ENDRINGER_I_TILTAKSDELTAKELSENE',
    OMGJORING_AVKORTER_PERIODE_MED_FLERE_TILTAK = 'OMGJORING_AVKORTER_PERIODE_MED_FLERE_TILTAK',
    OMGJORING_HAR_REVERSERT_OPPHOR = 'OMGJORING_HAR_REVERSERT_OPPHOR',
    OMGJORING_UTBETALING_SIMULERING_MANGLER = 'OMGJORING_UTBETALING_SIMULERING_MANGLER',
    OMGJORING_UTBETALING_STOTTER_IKKE_FEILUTBETALING = 'OMGJORING_UTBETALING_STOTTER_IKKE_FEILUTBETALING',
    OMGJORING_UTBETALING_STOTTER_IKKE_JUSTERING = 'OMGJORING_UTBETALING_STOTTER_IKKE_JUSTERING',
    OMGJORING_UTBETALING_KONTROLLSIMULERING_HAR_ENDRINGER = 'OMGJORING_UTBETALING_KONTROLLSIMULERING_HAR_ENDRINGER',
    OMGJORING_KAN_IKKE_FYLLES_UT = 'OMGJORING_KAN_IKKE_FYLLES_UT',
    OMGJORING_UGYLDIGE_MELDEPERIODER_FOR_HELG = 'OMGJORING_UGYLDIGE_MELDEPERIODER_FOR_HELG',
    OMGJORING_KAN_IKKE_SENDES_TIL_BESLUTNING = 'OMGJORING_KAN_IKKE_SENDES_TIL_BESLUTNING',

    ANNET_APEN_BEHANDLING = 'ANNET_APEN_BEHANDLING',
    ANNET_VEDTAK_FOR_SAMME_PERIODE = 'ANNET_VEDTAK_FOR_SAMME_PERIODE',
    ANNET_HAR_SOKT_FOR_SENT = 'ANNET_HAR_SOKT_FOR_SENT',
    ANNET_ER_UNDER_18_I_SOKNADSPERIODEN = 'ANNET_ER_UNDER_18_I_SOKNADSPERIODEN',
}

export type Saksopplysninger = {
    fødselsdato: SladdbarVerdi<Dato>;
    tiltaksdeltagelse: Tiltaksdeltakelse[];
    tiltaksdeltakelserSomFratarRett: TiltaksdeltakelseSomFratarRett[];
    periode: Nullable<Periode>;
    ytelser: Ytelse[];
    tiltakspengevedtakFraArena: ArenaTPVedtak[];
    dagpenger: Dagpengeperiode[];
    dagpengesøknader: Dagpengesøknad[];
    oppslagstidspunkt: Tidspunkt;
};

export type OppdaterBehandlingDTO = OppdaterSøknadsbehandlingDTO | OppdaterRevurderingDTO;

/** Sendes til backenden, og har derfor aldri sladdede verdier. */
export type OppdaterBehandlingBaseDTO = {
    resultat: RammebehandlingResultat;
    fritekstTilVedtaksbrev: Nullable<string>;
    begrunnelseVilkårsvurdering: Nullable<string>;
    skalJournalføreNotat: SkalJournalføreNotat;
    prioritering: Nullable<OppdaterPrioriteringDTO>;
};

export type RammebehandlingMedInnvilgelse =
    | SøknadsbehandlingInnvilgelse
    | RevurderingInnvilgelse
    | RevurderingForlengelse
    | OmgjøringInnvilgelse;

export type RammebehandlingResultatMedInnvilgelse = RammebehandlingMedInnvilgelse['resultat'];

/** Endringer beslutter har gjort i saksbehandlers valg, mens behandlingen er under beslutning. */
export type RammebehandlingBeslutterEndringer = {
    skalJournalføreNotat: Nullable<RammebehandlingSkalJournalføreNotatEndring>;
};

/** Bare begrunnelsene beslutter har endret valget for, er satt. */
export type RammebehandlingSkalJournalføreNotatEndring = {
    tidspunkt: Tidspunkt;
    vilkårsvurdering: VilkårsvurderingSkalJournalføreNotatEndring | null;
    barnetillegg: BarnetilleggSkalJournalføreNotatEndring | null;
};

export type VilkårsvurderingSkalJournalføreNotatEndring = {
    saksbehandler: boolean;
    beslutter: boolean;
};

export type BarnetilleggSkalJournalføreNotatEndring = {
    saksbehandler: boolean;
    beslutter: boolean;
};
