import {
    BrukersMeldekortProps,
    MeldekortBehandletAutomatiskStatus,
} from '~/lib/meldekort/typer/BrukersMeldekort';
import { BodyShort, InlineMessage, InlineMessageProps } from '@navikt/ds-react';
import { PartialRecord } from '~/types/UtilTypes';
import { formaterTidspunktKort } from '~/utils/date';

enum MetaStatus {
    Behandlet = 'Behandlet',
    Venter = 'Venter',
    SkalIkkeBehandles = 'SkalIkkeBehandles',
    MeldekortFeil = 'MeldekortFeil',
    SakFeil = 'SakFeil',
    TekniskFeil = 'Teknisk',
    UtbetalingFeil = 'Utbetaling',
}

type Props = {
    meldekort: BrukersMeldekortProps;
};

export const BrukersMeldekortAutomatiskBehandlingStatus = ({ meldekort }: Props) => {
    const { behandletAutomatiskStatus, behandlesAutomatiskNesteForsøk } = meldekort;

    const metaStatus = tilMetaStatus[behandletAutomatiskStatus];
    const metaTekst = tilMetaTekst[metaStatus];

    const statusTekst = tilStatusTekst[behandletAutomatiskStatus];

    return (
        <InlineMessage status={alertStatus[metaStatus]} size={'small'}>
            {metaTekst && <BodyShort size={'small'}>{`${metaTekst}: `}</BodyShort>}
            <BodyShort size={'small'} spacing={true} weight={'semibold'}>
                {statusTekst}
            </BodyShort>
            {behandlesAutomatiskNesteForsøk && (
                <BodyShort
                    size={'small'}
                    spacing={true}
                >{`Neste forsøk for automatisk behandling: ${formaterTidspunktKort(behandlesAutomatiskNesteForsøk)}`}</BodyShort>
            )}
        </InlineMessage>
    );
};

const alertStatus: Record<MetaStatus, InlineMessageProps['status']> = {
    [MetaStatus.Behandlet]: 'success',
    [MetaStatus.Venter]: 'info',
    [MetaStatus.SkalIkkeBehandles]: 'info',
    [MetaStatus.MeldekortFeil]: 'warning',
    [MetaStatus.SakFeil]: 'warning',
    [MetaStatus.TekniskFeil]: 'error',
    [MetaStatus.UtbetalingFeil]: 'warning',
} as const;

const tilMetaTekst: PartialRecord<MetaStatus, string> = {
    [MetaStatus.SkalIkkeBehandles]: 'Behandles ikke automatisk',
    [MetaStatus.MeldekortFeil]: 'Tilstand på meldekortet stoppet automatisk behandling',
    [MetaStatus.SakFeil]: 'Tilstand på saken stoppet automatisk behandling',
    [MetaStatus.TekniskFeil]: 'Teknisk feil ved automatisk behandling',
    [MetaStatus.UtbetalingFeil]: 'Utbetalingen kan ikke iverksettes automatisk',
} as const;

const tilMetaStatus: Record<MeldekortBehandletAutomatiskStatus, MetaStatus> = {
    [MeldekortBehandletAutomatiskStatus.BEHANDLET]: MetaStatus.Behandlet,

    [MeldekortBehandletAutomatiskStatus.VENTER_BEHANDLING]: MetaStatus.Venter,

    [MeldekortBehandletAutomatiskStatus.ALLEREDE_BEHANDLET]: MetaStatus.SkalIkkeBehandles,
    [MeldekortBehandletAutomatiskStatus.FOR_SENT_Å_KORRIGERE]: MetaStatus.SkalIkkeBehandles,
    [MeldekortBehandletAutomatiskStatus.TIDLIGERE_BEHANDLET_MANUELT]: MetaStatus.SkalIkkeBehandles,
    [MeldekortBehandletAutomatiskStatus.NYERE_INNSENDING_ER_BEHANDLET]:
        MetaStatus.SkalIkkeBehandles,
    [MeldekortBehandletAutomatiskStatus.FINNES_NYERE_MELDEKORT]: MetaStatus.SkalIkkeBehandles,
    [MeldekortBehandletAutomatiskStatus.SKAL_IKKE_BEHANDLES_AUTOMATISK]:
        MetaStatus.SkalIkkeBehandles,
    [MeldekortBehandletAutomatiskStatus.BEHANDLET_I_AVBRUTT_BEHANDLING]:
        MetaStatus.SkalIkkeBehandles,

    [MeldekortBehandletAutomatiskStatus.UTDATERT_MELDEPERIODE]: MetaStatus.MeldekortFeil,
    [MeldekortBehandletAutomatiskStatus.FOR_MANGE_DAGER_REGISTRERT]: MetaStatus.MeldekortFeil,
    [MeldekortBehandletAutomatiskStatus.KAN_IKKE_MELDE_HELG]: MetaStatus.MeldekortFeil,
    [MeldekortBehandletAutomatiskStatus.FOR_MANGE_DAGER_GODKJENT_FRAVÆR]: MetaStatus.MeldekortFeil,
    [MeldekortBehandletAutomatiskStatus.INGEN_DAGER_GIR_RETT]: MetaStatus.MeldekortFeil,

    [MeldekortBehandletAutomatiskStatus.ER_UNDER_REVURDERING]: MetaStatus.SakFeil,
    [MeldekortBehandletAutomatiskStatus.HAR_ÅPEN_BEHANDLING]: MetaStatus.SakFeil,
    [MeldekortBehandletAutomatiskStatus.MÅ_BEHANDLE_FØRSTE_KJEDE]: MetaStatus.SakFeil,
    [MeldekortBehandletAutomatiskStatus.MÅ_BEHANDLE_NESTE_KJEDE]: MetaStatus.SakFeil,

    [MeldekortBehandletAutomatiskStatus.HENTE_NAVKONTOR_FEILET]: MetaStatus.TekniskFeil,
    [MeldekortBehandletAutomatiskStatus.BEHANDLING_FEILET_PÅ_SAK]: MetaStatus.TekniskFeil,
    [MeldekortBehandletAutomatiskStatus.UTBETALING_FEILET_PÅ_SAK]: MetaStatus.TekniskFeil,
    [MeldekortBehandletAutomatiskStatus.UKJENT_FEIL]: MetaStatus.TekniskFeil,
    [MeldekortBehandletAutomatiskStatus.SIMULERING_FEILET]: MetaStatus.TekniskFeil,

    [MeldekortBehandletAutomatiskStatus.HAR_JUSTERING]: MetaStatus.UtbetalingFeil,
    [MeldekortBehandletAutomatiskStatus.HAR_FEILUTBETALING]: MetaStatus.UtbetalingFeil,
    [MeldekortBehandletAutomatiskStatus.HAR_TIDLIGERE_UTBETALING]: MetaStatus.UtbetalingFeil,
} as const;

const tilStatusTekst: Record<MeldekortBehandletAutomatiskStatus, string> = {
    [MeldekortBehandletAutomatiskStatus.BEHANDLET]: 'Automatisk behandlet',
    [MeldekortBehandletAutomatiskStatus.VENTER_BEHANDLING]: 'Venter på automatisk behandling',
    [MeldekortBehandletAutomatiskStatus.ALLEREDE_BEHANDLET]:
        'Vi tillot ikke automatisk korrigering når dette meldekortet ble mottatt',
    [MeldekortBehandletAutomatiskStatus.FOR_SENT_Å_KORRIGERE]:
        'Korrigeringen kom etter fristen for automatisk korrigering',
    [MeldekortBehandletAutomatiskStatus.TIDLIGERE_BEHANDLET_MANUELT]:
        'Korrigeringen kan ikke behandles automatisk, fordi meldeperioden er behandlet manuelt tidligere',
    [MeldekortBehandletAutomatiskStatus.NYERE_INNSENDING_ER_BEHANDLET]:
        'Korrigeringen kan ikke behandles automatisk, fordi en nyere innsending for meldeperioden allerede er behandlet',
    [MeldekortBehandletAutomatiskStatus.FINNES_NYERE_MELDEKORT]:
        'Bruker har sendt et nyere meldekort for meldeperioden, som behandles i stedet for dette',
    [MeldekortBehandletAutomatiskStatus.SKAL_IKKE_BEHANDLES_AUTOMATISK]:
        'Markert som skal ikke behandles automatisk',
    [MeldekortBehandletAutomatiskStatus.BEHANDLET_I_AVBRUTT_BEHANDLING]:
        'Meldekortet var med i en meldekortbehandling som ble avbrutt',
    [MeldekortBehandletAutomatiskStatus.UTDATERT_MELDEPERIODE]:
        'Meldekortet er basert på et utdatert vedtak',
    [MeldekortBehandletAutomatiskStatus.ER_UNDER_REVURDERING]: 'Saken er under revurdering',
    [MeldekortBehandletAutomatiskStatus.FOR_MANGE_DAGER_REGISTRERT]:
        'For mange dager registrert på meldekortet',
    [MeldekortBehandletAutomatiskStatus.KAN_IKKE_MELDE_HELG]: 'Saken tillater ikke melding i helg',
    [MeldekortBehandletAutomatiskStatus.FOR_MANGE_DAGER_GODKJENT_FRAVÆR]:
        'For mange sammenhengende dager med godkjent fravær',
    [MeldekortBehandletAutomatiskStatus.HENTE_NAVKONTOR_FEILET]:
        'Henting av brukers Nav-kontor feilet',
    [MeldekortBehandletAutomatiskStatus.BEHANDLING_FEILET_PÅ_SAK]: 'Feil relatert til behandlingen',
    [MeldekortBehandletAutomatiskStatus.UTBETALING_FEILET_PÅ_SAK]:
        'Feil relatert til beregning av utbetalingen',
    [MeldekortBehandletAutomatiskStatus.UKJENT_FEIL]: 'Ukjent feil',
    [MeldekortBehandletAutomatiskStatus.HAR_ÅPEN_BEHANDLING]:
        'Det fantes allerede en åpen behandling for meldeperioden',
    [MeldekortBehandletAutomatiskStatus.MÅ_BEHANDLE_FØRSTE_KJEDE]:
        'Første meldeperiode må alltid behandles først',
    [MeldekortBehandletAutomatiskStatus.MÅ_BEHANDLE_NESTE_KJEDE]:
        'Forrige meldeperiode var ikke behandlet - periodene må alltid behandles i kronologisk rekkefølge',
    [MeldekortBehandletAutomatiskStatus.INGEN_DAGER_GIR_RETT]:
        'Ingen dager gir rett i denne meldeperioden',
    [MeldekortBehandletAutomatiskStatus.HAR_JUSTERING]:
        'Simulering av utbetalingen viser justeringer',
    [MeldekortBehandletAutomatiskStatus.HAR_FEILUTBETALING]:
        'Simulering av utbetalingen viser feilutbetaling',
    [MeldekortBehandletAutomatiskStatus.SIMULERING_FEILET]:
        'Simulering av utbetalingen feilet, og er påkrevd for korrigeringer',
    [MeldekortBehandletAutomatiskStatus.HAR_TIDLIGERE_UTBETALING]:
        'Simulering av utbetalingen viser at meldeperioden allerede er utbetalt',
} as const;
