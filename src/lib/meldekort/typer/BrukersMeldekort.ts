import { Branded, Nullable } from '~/types/UtilTypes';
import { MeldekortId } from '~/lib/meldekort/typer/MeldekortId';
import { Dato, Tidspunkt } from '~/types/DatoTid';
import { MeldeperiodeId } from '~/lib/meldekort/typer/Meldeperiode';
import { MeldekortbehandlingId } from '~/lib/meldekort/typer/Meldekortbehandling';

export type BrukersMeldekortId = Branded<MeldekortId, 'brukersMeldekortId'>;

export enum BrukersMeldekortDagStatus {
    DELTATT_UTEN_LØNN_I_TILTAKET = 'DELTATT_UTEN_LØNN_I_TILTAKET',
    DELTATT_MED_LØNN_I_TILTAKET = 'DELTATT_MED_LØNN_I_TILTAKET',
    FRAVÆR_SYK = 'FRAVÆR_SYK',
    FRAVÆR_SYKT_BARN = 'FRAVÆR_SYKT_BARN',
    FRAVÆR_STERKE_VELFERDSGRUNNER_ELLER_JOBBINTERVJU = 'FRAVÆR_STERKE_VELFERDSGRUNNER_ELLER_JOBBINTERVJU',
    FRAVÆR_GODKJENT_AV_NAV = 'FRAVÆR_GODKJENT_AV_NAV',
    FRAVÆR_ANNET = 'FRAVÆR_ANNET',
    IKKE_BESVART = 'IKKE_BESVART',
    IKKE_RETT_TIL_TILTAKSPENGER = 'IKKE_RETT_TIL_TILTAKSPENGER',
    IKKE_TILTAKSDAG = 'IKKE_TILTAKSDAG',
}

export type BrukersMeldekortDagProps = {
    dato: Dato;
    status: BrukersMeldekortDagStatus;
};

export type BrukersMeldekortProps = {
    id: BrukersMeldekortId;
    /** Versjonen av meldeperioden bruker meldte for. */
    meldeperiodeId: MeldeperiodeId;
    mottatt: Tidspunkt;
    dager: BrukersMeldekortDagProps[];
    behandletAutomatiskStatus: MeldekortBehandletAutomatiskStatus;
    behandlesAutomatiskNesteForsøk: Nullable<Tidspunkt>;
    /** Behandlingen som først behandlet meldekortet. Settes når behandlingen iverksettes eller avbrytes. */
    behandlingId: Nullable<MeldekortbehandlingId>;
};

export enum MeldekortBehandletAutomatiskStatus {
    VENTER_BEHANDLING = 'VENTER_BEHANDLING',
    BEHANDLET = 'BEHANDLET',
    UKJENT_FEIL = 'UKJENT_FEIL',
    HENTE_NAVKONTOR_FEILET = 'HENTE_NAVKONTOR_FEILET',
    BEHANDLING_FEILET_PÅ_SAK = 'BEHANDLING_FEILET_PÅ_SAK',
    UTBETALING_FEILET_PÅ_SAK = 'UTBETALING_FEILET_PÅ_SAK',
    SKAL_IKKE_BEHANDLES_AUTOMATISK = 'SKAL_IKKE_BEHANDLES_AUTOMATISK',
    /**
     * Ikke lenger i bruk, men finnes på eldre meldekort.
     * Erstattet av FOR_SENT_Å_KORRIGERE, TIDLIGERE_BEHANDLET_MANUELT og NYERE_INNSENDING_ER_BEHANDLET.
     */
    ALLEREDE_BEHANDLET = 'ALLEREDE_BEHANDLET',
    FOR_SENT_Å_KORRIGERE = 'FOR_SENT_Å_KORRIGERE',
    TIDLIGERE_BEHANDLET_MANUELT = 'TIDLIGERE_BEHANDLET_MANUELT',
    NYERE_INNSENDING_ER_BEHANDLET = 'NYERE_INNSENDING_ER_BEHANDLET',
    /**
     * Bruker har sendt et nyere meldekort for meldeperioden før noen av dem ble behandlet.
     * Bare det nyeste er grunnlag for behandlingen, men alle knyttes til den.
     */
    FINNES_NYERE_MELDEKORT = 'FINNES_NYERE_MELDEKORT',
    UTDATERT_MELDEPERIODE = 'UTDATERT_MELDEPERIODE',
    BEHANDLET_I_AVBRUTT_BEHANDLING = 'BEHANDLET_I_AVBRUTT_BEHANDLING',
    ER_UNDER_REVURDERING = 'ER_UNDER_REVURDERING',
    FOR_MANGE_DAGER_REGISTRERT = 'FOR_MANGE_DAGER_REGISTRERT',
    KAN_IKKE_MELDE_HELG = 'KAN_IKKE_MELDE_HELG',
    FOR_MANGE_DAGER_GODKJENT_FRAVÆR = 'FOR_MANGE_DAGER_GODKJENT_FRAVÆR',
    HAR_ÅPEN_BEHANDLING = 'HAR_ÅPEN_BEHANDLING',
    MÅ_BEHANDLE_FØRSTE_KJEDE = 'MÅ_BEHANDLE_FØRSTE_KJEDE',
    MÅ_BEHANDLE_NESTE_KJEDE = 'MÅ_BEHANDLE_NESTE_KJEDE',
    INGEN_DAGER_GIR_RETT = 'INGEN_DAGER_GIR_RETT',
    HAR_JUSTERING = 'HAR_JUSTERING',
    HAR_FEILUTBETALING = 'HAR_FEILUTBETALING',
    SIMULERING_FEILET = 'SIMULERING_FEILET',
    HAR_TIDLIGERE_UTBETALING = 'HAR_TIDLIGERE_UTBETALING',
}

export enum BrukersMeldekortKjedeStatus {
    IKKE_MOTTATT = 'IKKE_MOTTATT',
    VENTER_BEHANDLING = 'VENTER_BEHANDLING',
    KORRIGERING_VENTER_BEHANDLING = 'KORRIGERING_VENTER_BEHANDLING',
    UNDER_BEHANDLING = 'UNDER_BEHANDLING',
    KORRIGERING_UNDER_BEHANDLING = 'KORRIGERING_UNDER_BEHANDLING',
    BEHANDLET = 'BEHANDLET',
    KORRIGERING_BEHANDLET = 'KORRIGERING_BEHANDLET',
    AVBRUTT = 'AVBRUTT',
    KORRIGERING_AVBRUTT = 'KORRIGERING_AVBRUTT',
}
