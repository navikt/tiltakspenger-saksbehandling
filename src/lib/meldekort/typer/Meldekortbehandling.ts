import { MeldeperiodeId } from './Meldeperiode';
import { Branded, Nullable } from '~/types/UtilTypes';
import { SladdbarVerdi } from '~/types/SladdetVerdi';
import { BrukersMeldekortId } from '~/lib/meldekort/typer/BrukersMeldekort';
import { Periode } from '~/types/Periode';
import { MeldeperiodeBeregningProps } from '~/lib/beregning-og-simulering/typer/Beregning';
import { SakId } from '~/lib/sak/SakTyper';
import { Attestering } from '~/lib/behandling-felles/typer/Attestering';
import {
    KanIkkeIverksetteUtbetalingGrunn,
    Utbetalingskontroll,
    Utbetalingsstatus,
} from '~/lib/_felles/utbetaling/utbetalingTyper';
import { Avbrutt } from '~/lib/behandling-felles/typer/Avbrutt';
import { SimulertBeregning } from '~/lib/beregning-og-simulering/typer/SimulertBeregning';
import { TilbakekrevingId } from '~/lib/tilbakekreving/typer/Tilbakekreving';
import { KlageId } from '~/lib/klage/typer/Klage';
import { VentestatusHendelse } from '~/lib/behandling-felles/typer/Ventestatus';
import { SaksbehandlerBehandlingKommando } from '~/lib/behandling-felles/typer/BehandlingFelles';
import { MeldeperiodeKjedeId } from '~/lib/meldekort/typer/Meldeperiodekjede';
import { MeldekortId } from '~/lib/meldekort/typer/MeldekortId';
import {
    OppdaterPrioriteringDTO,
    Prioritering,
} from '~/lib/_felles/prioritering/prioriteringTyper';
import { Dato, Tidspunkt } from '~/types/DatoTid';

export type MeldekortbehandlingId = Branded<MeldekortId, 'meldekortbehandlingId'>;

export enum MeldekortbehandlingStatus {
    KLAR_TIL_BEHANDLING = 'KLAR_TIL_BEHANDLING',
    UNDER_BEHANDLING = 'UNDER_BEHANDLING',
    KLAR_TIL_BESLUTNING = 'KLAR_TIL_BESLUTNING',
    UNDER_BESLUTNING = 'UNDER_BESLUTNING',
    GODKJENT = 'GODKJENT',
    AUTOMATISK_BEHANDLET = 'AUTOMATISK_BEHANDLET',
    AVBRUTT = 'AVBRUTT',
}

export enum MeldekortbehandlingDagStatus {
    // OBS! Ved endring av disse kodene så burde tilsvarende endringer gjøres for tekstene som utledes for brevene!
    IkkeRettTilTiltakspenger = 'IKKE_RETT_TIL_TILTAKSPENGER',
    IkkeBesvart = 'IKKE_BESVART',
    DeltattUtenLønnITiltaket = 'DELTATT_UTEN_LØNN_I_TILTAKET',
    DeltattMedLønnITiltaket = 'DELTATT_MED_LØNN_I_TILTAKET',
    IkkeTiltaksdag = 'IKKE_TILTAKSDAG',
    FraværSyk = 'FRAVÆR_SYK',
    FraværSyktBarn = 'FRAVÆR_SYKT_BARN',
    FraværSterkeVelferdsgrunnerEllerJobbintervju = 'FRAVÆR_STERKE_VELFERDSGRUNNER_ELLER_JOBBINTERVJU',
    FraværGodkjentAvNav = 'FRAVÆR_GODKJENT_AV_NAV',
    FraværAnnet = 'FRAVÆR_ANNET',
}

export enum ReduksjonAvYtelse {
    INGEN_REDUKSJON = 'INGEN_REDUKSJON',
    DELVIS_REDUKSJON = 'DELVIS_REDUKSJON',
    YTELSEN_FALLER_BORT = 'YTELSEN_FALLER_BORT',
}

export enum MeldeperiodebehandlingType {
    FØRSTE_BEHANDLING = 'FØRSTE_BEHANDLING',
    KORRIGERING = 'KORRIGERING',
}

export type MeldekortDagProps = {
    dato: Dato;
    status: MeldekortbehandlingDagStatus;
};

export type MeldekortDagBeregnetProps = {
    dato: Dato;
    status: MeldekortbehandlingDagStatus;
    reduksjonAvYtelsePåGrunnAvFravær?: ReduksjonAvYtelse;
    beregningsdag?: MeldekortBeregningsdag;
};

export type MeldekortBeregningsdag = {
    beløp: number;
    prosent: number;
    barnetillegg: number;
};

export type OppdaterMeldekortbehandlingDTO = {
    meldeperioder: OppdatertMeldeperiodeDTO[];
    begrunnelse: Nullable<string>;
    tekstTilVedtaksbrev: Nullable<string>;
    skalJournalføreVedtaksbrev: boolean;
    skalDistribuereVedtaksbrev: boolean;
    skalJournalføreNotat: boolean;
    prioritering: Nullable<OppdaterPrioriteringDTO>;
};

/**
 * Sendes med ved lagring, slik at backend avviser lagringen dersom behandlingen er endret siden den ble hentet.
 * Holdes utenfor skjemaets DTO, slik at sammenligningen av ulagrede endringer ikke påvirkes.
 */
export type OppdaterMeldekortbehandlingRequest = OppdaterMeldekortbehandlingDTO & {
    sistEndret: Tidspunkt;
};

export type OppdatertMeldeperiodeDTO = {
    dager: OppdaterMeldekortdagDTO[];
    kjedeId: MeldeperiodeKjedeId;
};

type OppdaterMeldekortdagDTO = {
    dato: Dato;
    status: MeldekortbehandlingDagStatus;
};

export type MeldeperiodebehandlingProps = {
    meldeperiodeId: MeldeperiodeId;
    kjedeId: MeldeperiodeKjedeId;
    /** Meldekortene fra bruker som behandles, sortert eldst først. Oppdateres når behandlingen lagres. */
    brukersMeldekortIder: BrukersMeldekortId[];
    periode: Periode;
    dager: MeldekortDagProps[];
    beregning: Nullable<MeldeperiodeBeregningProps>;
    type: MeldeperiodebehandlingType;
};

export type MeldekortbehandlingProps = {
    id: MeldekortbehandlingId;
    sakId: SakId;
    saksbehandler: Nullable<string>;
    beslutter: Nullable<string>;
    opprettet: Tidspunkt;
    sistEndret: Tidspunkt;
    godkjentTidspunkt: Nullable<Tidspunkt>;
    status: MeldekortbehandlingStatus;
    erAvsluttet: boolean;
    navkontor: SladdbarVerdi<string>;
    navkontorNavn: SladdbarVerdi<Nullable<string>>;
    begrunnelse: SladdbarVerdi<Nullable<string>>;
    attesteringer: Attestering[];
    utbetalingsstatus: Utbetalingsstatus;
    /** Sammenhengende totalperiode på tvers av alle meldeperioder, eller null dersom behandlingen ikke har noen meldeperioder */
    periode: Nullable<Periode>;
    meldeperioder: MeldeperiodebehandlingProps[];
    avbrutt: Nullable<Avbrutt>;
    simulertBeregning: Nullable<SimulertBeregning>;
    utbetalingskontroll: Nullable<Utbetalingskontroll>;
    kanIkkeIverksetteUtbetaling: Nullable<KanIkkeIverksetteUtbetalingGrunn>;
    kanIkkeIverksetteUtbetalingMelding: Nullable<string>;
    tekstTilVedtaksbrev: SladdbarVerdi<Nullable<string>>;
    tilbakekrevingId: Nullable<TilbakekrevingId>;
    klagebehandlingId: Nullable<KlageId>;
    /** Behandlingen samler meldekort fra bruker som ikke kan behandles automatisk, fram til en saksbehandler tar den. */
    erAkkumulator: boolean;
    skalJournalføreVedtaksbrev: boolean;
    skalDistribuereVedtaksbrev: boolean;
    skalJournalføreNotat: boolean;
    beslutterEndringer: MeldekortbehandlingBeslutterEndringer;
    /** Prioriterte behandlinger ligger alltid øverst i benken. */
    prioritering: Nullable<Prioritering>;
    ventestatus: VentestatusHendelse[];
    gyldigeKommandoer: SaksbehandlerBehandlingKommando[];
};

/** Endringer beslutter har gjort i saksbehandlers valg, mens behandlingen er under beslutning. */
export type MeldekortbehandlingBeslutterEndringer = {
    skalJournalføreNotat: Nullable<MeldekortbehandlingSkalJournalføreNotatEndring>;
    skalJournalføreVedtaksbrev: Nullable<MeldekortbehandlingSkalJournalføreVedtaksbrevEndring>;
    skalDistribuereVedtaksbrev: Nullable<MeldekortbehandlingSkalDistribuereVedtaksbrevEndring>;
};

export type MeldekortbehandlingSkalJournalføreVedtaksbrevEndring = {
    tidspunkt: Tidspunkt;
    saksbehandler: boolean;
    beslutter: boolean;
};

export type MeldekortbehandlingSkalDistribuereVedtaksbrevEndring = {
    tidspunkt: Tidspunkt;
    saksbehandler: boolean;
    beslutter: boolean;
};

export type MeldekortbehandlingSkalJournalføreNotatEndring = {
    tidspunkt: Tidspunkt;
    saksbehandler: boolean;
    beslutter: boolean;
};
