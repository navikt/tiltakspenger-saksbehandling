import { BodyShort, Heading, HStack, Tag, VStack } from '@navikt/ds-react';
import { InboxDownIcon } from '@navikt/aksel-icons';
import { useSak } from '~/lib/sak/SakContext';
import {
    useMeldekortbehandling,
    useMeldekortbehandlingSkjema,
} from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContext';
import { formaterDatotekst, formaterTidspunkt } from '~/utils/date';
import { DetaljHorisontal } from '~/lib/_felles/detaljer/DetaljHorisontal';
import { BehandlingStatusTags } from '~/lib/behandling-felles/status/BehandlingStatusTags';
import { MeldekortbehandlingSeksjon } from '~/lib/meldekort/meldekortbehandling/layout/MeldekortbehandlingSeksjon';
import { MeldekortbehandlingMeny } from '~/lib/meldekort/felles/meny/MeldekortbehandlingMeny';
import {
    erBehandlingSattPåVent,
    erBehandlingUnderkjent,
} from '~/lib/behandling-felles/utils/behandlingUtils';
import OppsummeringAvVentestatus from '~/lib/behandling-felles/oppsummeringer/ventestatus/OppsummeringAvVentestatus';
import { MeldekortbehandlingUnderkjentStatus } from '~/lib/meldekort/meldekortbehandling/header/underkjent-status/MeldekortbehandlingUnderkjentStatus';
import { TilbakekrevingOppsummering } from '~/lib/tilbakekreving/TilbakekrevingOppsummering';
import OppsummeringAvKlageForRammebehandling from '~/lib/behandling-felles/oppsummeringer/klage/oppsummeringAvKlageForRammebehandling/OppsummeringAvKlageForRammebehandling';
import { hentKlagebehandling } from '~/lib/sak/sakUtils';

import style from './MeldekortbehandlingHeader.module.css';
import { erMeldekortbehandlingGodkjent } from '~/lib/meldekort/utils/meldekortbehandlingUtils';
import { MeldekortbehandlingStatus } from '~/lib/meldekort/typer/Meldekortbehandling';
import { UbehandledeMeldekortVarsel } from '~/lib/meldekort/felles/ubehandlede-meldekort/UbehandledeMeldekortVarsel';

export const MeldekortbehandlingHeader = () => {
    const { sak } = useSak();
    const { førsteDagSomGirRett, sisteDagSomGirRett, kanSendeInnHelgForMeldekort } = sak;

    const meldekortbehandling = useMeldekortbehandling();
    const {
        saksbehandler,
        beslutter,
        opprettet,
        sistEndret,
        godkjentTidspunkt,
        ventestatus,
        attesteringer,
        tilbakekrevingId,
        klagebehandlingId,
        erAkkumulator,
        status,
    } = meldekortbehandling;

    // Taggen viser at behandlingen samler nye meldekort, som den bare gjør før den sendes til beslutning.
    const samlerMeldekort =
        erAkkumulator &&
        (status === MeldekortbehandlingStatus.KLAR_TIL_BEHANDLING ||
            status === MeldekortbehandlingStatus.UNDER_BEHANDLING);

    const { meldeperioder } = useMeldekortbehandlingSkjema();

    return (
        <MeldekortbehandlingSeksjon className={style.outer} gap={'space-16'}>
            <MeldekortbehandlingSeksjon.Venstre gap={'space-16'}>
                <Heading size={'medium'} level={'1'}>
                    {'Meldekortbehandling'}
                </Heading>

                <HStack gap={'space-8'}>
                    <BehandlingStatusTags behandling={meldekortbehandling} />
                    {samlerMeldekort && (
                        <Tag variant={'moderate'} data-color={'info'} icon={<InboxDownIcon />}>
                            {'Samler meldekort'}
                        </Tag>
                    )}
                </HStack>

                <BodyShort as={'div'} size={'small'} className={style.tidspunkter}>
                    <strong>{'Opprettet:'}</strong>
                    <span>{formaterTidspunkt(opprettet)}</span>
                    <strong>{'Sist endret:'}</strong>
                    <span>{formaterTidspunkt(sistEndret)}</span>
                    {godkjentTidspunkt && (
                        <>
                            <strong>{'Iverksatt:'}</strong>
                            <span>{formaterTidspunkt(godkjentTidspunkt)}</span>
                        </>
                    )}
                </BodyShort>
            </MeldekortbehandlingSeksjon.Venstre>

            <MeldekortbehandlingSeksjon.Høyre gap={'space-24'}>
                <HStack gap={'space-16'} justify={'space-between'}>
                    <VStack gap={'space-8'}>
                        <HStack gap={'space-16'}>
                            <DetaljHorisontal navn={'Saksbehandler:'}>
                                {saksbehandler ?? 'Ikke tildelt'}
                            </DetaljHorisontal>
                            <DetaljHorisontal navn={'Beslutter:'}>
                                {beslutter ?? 'Ikke tildelt'}
                            </DetaljHorisontal>
                        </HStack>

                        <HStack gap={'space-16'}>
                            <DetaljHorisontal navn={'Første dag med rett:'}>
                                {førsteDagSomGirRett ? formaterDatotekst(førsteDagSomGirRett) : '-'}
                            </DetaljHorisontal>
                            <DetaljHorisontal navn={'Siste dag med rett:'}>
                                {sisteDagSomGirRett ? formaterDatotekst(sisteDagSomGirRett) : '-'}
                            </DetaljHorisontal>
                        </HStack>
                        <HStack>
                            <DetaljHorisontal navn={'Kan melde helg:'}>
                                {kanSendeInnHelgForMeldekort ? 'Ja' : 'Nei'}
                            </DetaljHorisontal>
                        </HStack>
                    </VStack>

                    <VStack justify={'end'}>
                        <MeldekortbehandlingMeny
                            meldekortbehandling={meldekortbehandling}
                            kallesFra={'behandling'}
                        />
                    </VStack>
                </HStack>

                {erBehandlingUnderkjent(meldekortbehandling) && (
                    <MeldekortbehandlingUnderkjentStatus attesteringer={attesteringer} />
                )}

                {erBehandlingSattPåVent(meldekortbehandling) && (
                    <OppsummeringAvVentestatus
                        ventestatus={ventestatus.atNonNull(0)}
                        historikk={ventestatus}
                    />
                )}

                {tilbakekrevingId && (
                    <TilbakekrevingOppsummering tilbakekrevingId={tilbakekrevingId} />
                )}

                {/* TODO: egen oppsummeringskomponent for meldekort? */}
                {klagebehandlingId && (
                    <OppsummeringAvKlageForRammebehandling
                        klagebehandling={hentKlagebehandling(sak, klagebehandlingId)}
                    />
                )}

                {!erMeldekortbehandlingGodkjent(meldekortbehandling) && (
                    <UbehandledeMeldekortVarsel
                        meldeperiodekjeder={sak.meldeperiodeKjeder}
                        skjema={meldeperioder}
                    />
                )}
            </MeldekortbehandlingSeksjon.Høyre>
        </MeldekortbehandlingSeksjon>
    );
};
