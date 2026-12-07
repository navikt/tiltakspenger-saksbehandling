import { Barnetillegg, OppdaterBarnetilleggDTO } from './Barnetillegg';
import {
    Rammebehandlingstype,
    OppdaterBehandlingBaseDTO,
    RammebehandlingBase,
} from './Rammebehandling';
import { Nullable } from '~/types/UtilTypes';
import { Omgjøringsgrad, VedtakId } from './Rammevedtak';
import {
    Innvilgelsesperioder,
    LagredeInnvilgelsesperioder,
} from '~/lib/rammebehandling/typer/Innvilgelsesperiode';
import { Periode } from '~/types/Periode';
import { Dato, Tidspunkt } from '~/types/DatoTid';
import { PeriodeForReversertOpphør } from '~/lib/rammebehandling/typer/ReversertOpphør';

export enum TiltaksdeltakerEndringType {
    AVBRUTT_DELTAKELSE = 'AVBRUTT_DELTAKELSE',
    IKKE_AKTUELL_DELTAKELSE = 'IKKE_AKTUELL_DELTAKELSE',
    HAR_TILTAK_SOM_FRATAR_RETT = 'HAR_TILTAK_SOM_FRATAR_RETT',
    FORLENGELSE = 'FORLENGELSE',
    AVKORTET = 'AVKORTET',
    ENDRET_SLUTTDATO = 'ENDRET_SLUTTDATO',
    ENDRET_STARTDATO = 'ENDRET_STARTDATO',
    ENDRET_DELTAKELSESMENGDE = 'ENDRET_DELTAKELSESMENGDE',
    ENDRET_STATUS = 'ENDRET_STATUS',
}

export type TiltaksdeltakerEndring =
    | { type: TiltaksdeltakerEndringType.AVBRUTT_DELTAKELSE }
    | { type: TiltaksdeltakerEndringType.IKKE_AKTUELL_DELTAKELSE }
    | { type: TiltaksdeltakerEndringType.HAR_TILTAK_SOM_FRATAR_RETT }
    | { type: TiltaksdeltakerEndringType.FORLENGELSE; nySluttdato: Dato }
    | { type: TiltaksdeltakerEndringType.AVKORTET; nySluttdato: Dato }
    | { type: TiltaksdeltakerEndringType.ENDRET_SLUTTDATO; nySluttdato: Nullable<Dato> }
    | { type: TiltaksdeltakerEndringType.ENDRET_STARTDATO; nyStartdato: Nullable<Dato> }
    | {
          type: TiltaksdeltakerEndringType.ENDRET_DELTAKELSESMENGDE;
          nyDeltakelsesprosent: Nullable<number>;
          nyDagerPerUke: Nullable<number>;
      }
    | { type: TiltaksdeltakerEndringType.ENDRET_STATUS; nyStatus: string };

export type AutomatiskOpprettetGrunn = {
    endringer: TiltaksdeltakerEndring[];
    lagtTil: Tidspunkt;
    // Grunnen er lagt til etter at behandlingen sist ble lagret, og saksbehandler har kanskje ikke sett den.
    lagtTilEtterSistEndret: boolean;
};

type RevurderingBase = RammebehandlingBase & {
    type: Rammebehandlingstype.REVURDERING;
    resultat: RevurderingResultat;
    /**
     * Alle grunnene revurderingen ble automatisk opprettet eller oppdatert for, i rekkefølgen de ble lagt til.
     * En åpen ubestemt revurdering får en ny grunn når tiltaksdeltakelsen endres igjen.
     */
    automatiskOpprettedeGrunner: AutomatiskOpprettetGrunn[];
    /** Er bare utfylt for omgjøringer. */
    perioderForReversertOpphør: PeriodeForReversertOpphør[];
};

export type RevurderingStans = RevurderingBase & {
    resultat: RevurderingResultat.STANS;
    valgtHjemmelHarIkkeRettighet: Nullable<HjemmelForStans[]>;
    harValgtStansFraFørsteDagSomGirRett: Nullable<boolean>;
    harValgtStansTilSisteDagSomGirRett: Nullable<boolean>;
};

export type RevurderingInnvilgelse = RevurderingBase & {
    resultat: RevurderingResultat.INNVILGELSE;
    innvilgelsesperioder: Nullable<LagredeInnvilgelsesperioder>;
    barnetillegg: Nullable<Barnetillegg>;
};

// En tiltaksdeltakelse i vedtaket som forlenges.
// Den kan forlenges fra dagen etter at den sist var innvilget i vedtaket, også om det er før vedtaket slutter.
export type TiltaksdeltakelseIForlengetVedtak = {
    internDeltakelseId: string;
    // Periodene tiltaksdeltakelsen er innvilget i vedtaket.
    innvilgetIVedtaket: Periode[];
    forlengesFraOgMed: Dato;
    // Om tiltaksdeltakelsen i saksopplysningene varer lenger enn den er innvilget i vedtaket.
    kanForlenges: boolean;
};

// Forlenger et innvilget vedtak, fra dagen etter det slutter eller fra dagen etter et tiltak sluttet tidligere i vedtaket.
// Starter forlengelsen inne i vedtaket, videreføres tiltakene som er innvilget i vedtaket fra og med samme dag.
// Saksbehandler velger tiltakene og periodene for dem, som ved innvilgelse.
// Innvilgelsesperiodene og barnetillegget er null til tiltakene er valgt.
export type RevurderingForlengelse = RevurderingBase & {
    resultat: RevurderingResultat.FORLENGELSE;
    forlengerRammevedtakId: VedtakId;
    forlengesFraOgMed: Dato;
    // Om saksbehandler har valgt barnetillegget selv. Ellers er det utledet fra vedtaket som forlenges.
    harEndretBarnetillegg: boolean;
    // Om barnetillegget ikke kunne utledes fra vedtaket som forlenges. Da er harEndretBarnetillegg alltid true.
    kanIkkeUtledeBarnetillegg: boolean;
    // Tiltaksdeltakelsene i vedtaket. Deltakelsen fra slutten av vedtaket kommer først.
    tiltaksdeltakelserIVedtaket: TiltaksdeltakelseIForlengetVedtak[];
    innvilgelsesperioder: Nullable<LagredeInnvilgelsesperioder>;
    barnetillegg: Nullable<Barnetillegg>;
};

export type OmgjøringInnvilgelse = RevurderingBase & {
    resultat: RevurderingResultat.OMGJØRING;
    vedtaksperiode: Periode;
    innvilgelsesperioder: Nullable<LagredeInnvilgelsesperioder>;
    barnetillegg: Nullable<Barnetillegg>;
    omgjørRammevedtak: OmgjørRammevedtak[];
    skalSendeVedtaksbrev: boolean;
};

export type OmgjøringOpphør = RevurderingBase & {
    resultat: RevurderingResultat.OMGJØRING_OPPHØR;
    vedtaksperiode: Periode;
    valgteHjemler: HjemmelForOpphør[];
    omgjørRammevedtak: OmgjørRammevedtak[];
};

export type OmgjøringIkkeValgt = RevurderingBase & {
    resultat: RevurderingResultat.OMGJØRING_IKKE_VALGT;
    omgjørRammevedtak: OmgjørRammevedtak[];
};

// Vedtakene (og periodene av dem) som omgjøres av behandlingen, sortert på periode.
// Samme vedtak kan forekomme flere ganger dersom det omgjøres over flere perioder.
export type OmgjørRammevedtak = {
    vedtakId: VedtakId;
    periode: Periode;
    omgjøringsgrad: Omgjøringsgrad;
};

export type Omgjøring = OmgjøringInnvilgelse | OmgjøringOpphør | OmgjøringIkkeValgt;

// Opprettet av systemet når det ikke kan utlede hvilken type revurdering en endring krever.
// Saksbehandler må konvertere den til en annen type, eller avbryte den, før den kan behandles.
export type RevurderingUbestemt = RevurderingBase & {
    resultat: RevurderingResultat.UBESTEMT;
};

export type Revurdering =
    | RevurderingStans
    | RevurderingInnvilgelse
    | RevurderingForlengelse
    | Omgjøring
    | RevurderingUbestemt;

export enum RevurderingResultat {
    STANS = 'STANS',
    INNVILGELSE = 'REVURDERING_INNVILGELSE',
    OMGJØRING = 'OMGJØRING',
    OMGJØRING_OPPHØR = 'OMGJØRING_OPPHØR',
    OMGJØRING_IKKE_VALGT = 'OMGJØRING_IKKE_VALGT',
    FORLENGELSE = 'FORLENGELSE',
    UBESTEMT = 'UBESTEMT',
}

export type OmgjøringResultat =
    | RevurderingResultat.OMGJØRING
    | RevurderingResultat.OMGJØRING_OPPHØR
    | RevurderingResultat.OMGJØRING_IKKE_VALGT;

export type OppdaterRevurderingStansDTO = OppdaterBehandlingBaseDTO & {
    resultat: RevurderingResultat.STANS;
    valgteHjemler: HjemmelForStans[];
    skalSendeVedtaksbrev: boolean;
} & (
        | {
              stansFraOgMed: null;
              harValgtStansFraFørsteDagSomGirRett: true;
          }
        | {
              stansFraOgMed: Dato;
              harValgtStansFraFørsteDagSomGirRett: false;
          }
    );

export type OppdaterRevurderingInnvilgelseDTO = OppdaterBehandlingBaseDTO & {
    resultat: RevurderingResultat.INNVILGELSE;
    innvilgelsesperioder: Innvilgelsesperioder;
    barnetillegg: OppdaterBarnetilleggDTO;
    skalSendeVedtaksbrev: boolean;
};

export type OppdaterRevurderingForlengelseDTO = OppdaterBehandlingBaseDTO & {
    resultat: RevurderingResultat.FORLENGELSE;
    // Forlengelsen må starte første dag som forlenges, videreføre tiltakene i vedtaket fra og med samme dag, og kan ha hull.
    innvilgelsesperioder: Innvilgelsesperioder;
    // Null betyr at barnetillegget utledes fra vedtaket som forlenges.
    barnetillegg: Nullable<OppdaterBarnetilleggDTO>;
    skalSendeVedtaksbrev: boolean;
};

export type OppdaterOmgjøringInnvilgelseDTO = OppdaterBehandlingBaseDTO & {
    resultat: RevurderingResultat.OMGJØRING;
    innvilgelsesperioder: Innvilgelsesperioder;
    barnetillegg: OppdaterBarnetilleggDTO;
    vedtaksperiode: Periode;
    skalSendeVedtaksbrev: boolean;
};

export type OppdaterOmgjøringOpphørDTO = OppdaterBehandlingBaseDTO & {
    resultat: RevurderingResultat.OMGJØRING_OPPHØR;
    vedtaksperiode: Periode;
    valgteHjemler: HjemmelForOpphør[];
    skalSendeVedtaksbrev: boolean;
};

export type OppdaterOmgjøringIkkeValgtDTO = OppdaterBehandlingBaseDTO & {
    resultat: RevurderingResultat.OMGJØRING_IKKE_VALGT;
};

export type OppdaterOmgjøringDTO =
    OppdaterOmgjøringInnvilgelseDTO | OppdaterOmgjøringOpphørDTO | OppdaterOmgjøringIkkeValgtDTO;

export type OppdaterRevurderingDTO =
    | OppdaterRevurderingStansDTO
    | OppdaterRevurderingInnvilgelseDTO
    | OppdaterRevurderingForlengelseDTO
    | OppdaterOmgjøringDTO;

export type StartRevurderingDTO = {
    revurderingType: RevurderingResultat;
    rammevedtakIdSomOmgjøres?: Nullable<VedtakId>;
    rammevedtakIdSomForlenges?: Nullable<VedtakId>;
};

export enum HjemmelForStans {
    DeltarIkkePåArbeidsmarkedstiltak = 'DeltarIkkePåArbeidsmarkedstiltak',
    Alder = 'Alder',
    Livsoppholdytelser = 'Livsoppholdytelser',
    Kvalifiseringsprogrammet = 'Kvalifiseringsprogrammet',
    Introduksjonsprogrammet = 'Introduksjonsprogrammet',
    LønnFraTiltaksarrangør = 'LønnFraTiltaksarrangør',
    LønnFraAndre = 'LønnFraAndre',
    Institusjonsopphold = 'Institusjonsopphold',
    IkkeLovligOpphold = 'IkkeLovligOpphold',
    RettTilDagpenger = 'RettTilDagpenger',
}

export enum HjemmelForOpphør {
    DeltarIkkePåArbeidsmarkedstiltak = 'DeltarIkkePåArbeidsmarkedstiltak',
    Alder = 'Alder',
    Livsoppholdytelser = 'Livsoppholdytelser',
    Kvalifiseringsprogrammet = 'Kvalifiseringsprogrammet',
    Introduksjonsprogrammet = 'Introduksjonsprogrammet',
    LønnFraTiltaksarrangør = 'LønnFraTiltaksarrangør',
    LønnFraAndre = 'LønnFraAndre',
    Institusjonsopphold = 'Institusjonsopphold',
    IkkeLovligOpphold = 'IkkeLovligOpphold',
    FremmetForSent = 'FremmetForSent',
    RettTilDagpenger = 'RettTilDagpenger',
}
