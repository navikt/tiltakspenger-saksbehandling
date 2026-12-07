import { ReactElement, useState } from 'react';
import { BodyShort, Button, Heading, HStack } from '@navikt/ds-react';
import {
    ArrowRightIcon,
    ArrowsCirclepathIcon,
    CircleSlashIcon,
    TrashIcon,
} from '@navikt/aksel-icons';
import { Separator } from '~/lib/_felles/separator/Separator';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { VedtakSeksjon } from '~/lib/rammebehandling/felles/layout/seksjon/VedtakSeksjon';
import { useRevurderingBehandling } from '~/lib/rammebehandling/context/BehandlingContext';
import { RevurderingAutomatiskOpprettetGrunn } from '~/lib/rammebehandling/revurdering/felles/automatisk-opprettet-grunn/RevurderingAutomatiskOpprettetGrunn';
import {
    KonverterRevurderingBody,
    KonverterRevurderingTil,
    konverteringsalternativer,
    konverterRevurderingTilTekst,
    RammebehandlingKonverter,
} from '~/lib/rammebehandling/felles/meny/handlinger/RammebehandlingKonverter';
import { RammebehandlingAvslutt } from '~/lib/rammebehandling/felles/meny/handlinger/RammebehandlingAvslutt';
import { RevurderingResultat } from '~/lib/rammebehandling/typer/Revurdering';
import { Rammebehandlingsstatus } from '~/lib/rammebehandling/typer/Rammebehandling';
import { SaksbehandlerBehandlingKommando } from '~/lib/behandling-felles/typer/BehandlingFelles';
import { useSak } from '~/lib/sak/SakContext';
import { useNotification } from '~/lib/_felles/notifications/NotificationContext';
import { PersonoversiktTab } from '~/lib/personoversikt/Personoversikt';
import { personoversiktUrl } from '~/utils/urls';
import { useFetchJsonFraApi } from '~/utils/fetch/useFetchFraApi';
import { SakProps } from '~/lib/sak/SakTyper';

// Samme ikoner som i menyen for å opprette behandling på personoversikten.
const konverterRevurderingTilIkon: Record<KonverterRevurderingTil, ReactElement> = {
    [RevurderingResultat.FORLENGELSE]: <ArrowRightIcon aria-hidden />,
    [RevurderingResultat.STANS]: <CircleSlashIcon aria-hidden />,
    [RevurderingResultat.OMGJØRING]: <ArrowsCirclepathIcon aria-hidden />,
};

/**
 * En ubestemt revurdering er opprettet av systemet fordi det ikke kunne utlede hvilken type revurdering en endring krever.
 * Saksbehandler må konvertere den til en annen type eller avslutte den, så valgene vises direkte på siden og ikke bare i menyen.
 * Typen kan velges uten at behandlingen er tildelt først, og saksbehandleren som velger tildeles den da i samme handling.
 * Stans og omgjøring velges uten bekreftelse, mens forlengelse åpner en dialog for å velge vedtaket som forlenges.
 */
export const RevurderingUbestemtVedtak = () => {
    const { behandling } = useRevurderingBehandling();
    const { sak, setSak } = useSak();
    const { navigateWithNotification } = useNotification();

    const [forlengelseÅpen, setForlengelseÅpen] = useState(false);
    const [valgtType, setValgtType] = useState<KonverterRevurderingTil | null>(null);
    const [visAvslutt, setVisAvslutt] = useState(false);

    const {
        gyldigeKommandoer,
        automatiskOpprettedeGrunner,
        manueltBehandlesGrunner,
        status,
        saksbehandler,
    } = behandling;

    const kanKonvertere = gyldigeKommandoer.includes(
        SaksbehandlerBehandlingKommando.KonverterRevurdering,
    );
    const kanAvslutte = gyldigeKommandoer.includes(SaksbehandlerBehandlingKommando.Avbryt);
    const erAvsluttet = status === Rammebehandlingsstatus.AVBRUTT;

    const {
        trigger: konverter,
        error: konverteringsfeil,
        isMutating: konverterer,
    } = useFetchJsonFraApi<SakProps, KonverterRevurderingBody>(
        `/sak/${sak.sakId}/behandling/${behandling.id}/konverter`,
        'POST',
    );

    const velgType = (til: KonverterRevurderingTil) => {
        if (til === RevurderingResultat.FORLENGELSE) {
            setForlengelseÅpen(true);
            return;
        }
        setValgtType(til);
        konverter({
            revurderingType: til,
            rammevedtakIdSomForlenges: null,
            antallVisteAutomatiskOpprettedeGrunner: automatiskOpprettedeGrunner.length,
        }).then((oppdatertSak) => {
            if (oppdatertSak) {
                setSak(oppdatertSak);
            }
        });
    };

    return (
        <>
            <Heading size={'medium'} level={'1'} spacing={true}>
                {'Ubestemt revurdering'}
            </Heading>
            {automatiskOpprettedeGrunner.length > 0 && (
                <>
                    <RevurderingAutomatiskOpprettetGrunn
                        automatiskOpprettedeGrunner={automatiskOpprettedeGrunner}
                        manueltBehandlesGrunner={manueltBehandlesGrunner}
                    />
                    <Separator />
                </>
            )}
            {!erAvsluttet && (
                <VedtakSeksjon>
                    <VedtakSeksjon.Venstre gap={'space-16'}>
                        <Heading size={'small'} level={'2'}>
                            {'Hva skal skje med revurderingen?'}
                        </Heading>
                        <BodyShort>
                            {
                                'Systemet kunne ikke avgjøre hvilken revurdering endringen krever. Velg typen revurdering før du behandler den, eller avslutt revurderingen dersom endringen ikke skal føre til et nytt vedtak.'
                            }
                        </BodyShort>

                        {!kanKonvertere && (
                            <Infokort variant={'info'} size={'small'}>
                                {
                                    'Du kan ikke velge type revurdering. Behandlingen kan være tildelt en annen saksbehandler eller satt på vent.'
                                }
                            </Infokort>
                        )}

                        {kanKonvertere && saksbehandler === null && (
                            <Infokort variant={'info'} size={'small'}>
                                {'Behandlingen blir tildelt deg når du velger type.'}
                            </Infokort>
                        )}

                        <HStack gap={'space-8'}>
                            {konverteringsalternativer(RevurderingResultat.UBESTEMT).map((til) => (
                                <Button
                                    key={til}
                                    variant={'secondary'}
                                    size={'small'}
                                    icon={konverterRevurderingTilIkon[til]}
                                    disabled={!kanKonvertere || (konverterer && valgtType !== til)}
                                    loading={konverterer && valgtType === til}
                                    onClick={() => velgType(til)}
                                >
                                    {konverterRevurderingTilTekst[til]}
                                </Button>
                            ))}
                        </HStack>

                        {konverteringsfeil && (
                            <Infokort
                                variant={'feil'}
                                header={'Kunne ikke endre revurderingen'}
                            >{`Feil: ${konverteringsfeil.message} (kode ${konverteringsfeil.status})`}</Infokort>
                        )}

                        <div>
                            <Button
                                variant={'secondary'}
                                data-color={'danger'}
                                size={'small'}
                                icon={<TrashIcon aria-hidden />}
                                disabled={!kanAvslutte || konverterer}
                                onClick={() => setVisAvslutt(true)}
                            >
                                {'Avslutt'}
                            </Button>
                        </div>
                    </VedtakSeksjon.Venstre>
                </VedtakSeksjon>
            )}

            {forlengelseÅpen && (
                <RammebehandlingKonverter
                    sakId={sak.sakId}
                    saksnummer={sak.saksnummer}
                    behandlingId={behandling.id}
                    til={RevurderingResultat.FORLENGELSE}
                    alleRammevedtak={sak.alleRammevedtak}
                    antallVisteAutomatiskOpprettedeGrunner={automatiskOpprettedeGrunner.length}
                    tildelesDeg={saksbehandler === null}
                    erUbestemt={true}
                    åpen={true}
                    onClose={() => setForlengelseÅpen(false)}
                    onSuccess={(oppdatertSak) => {
                        setForlengelseÅpen(false);
                        setSak(oppdatertSak);
                    }}
                />
            )}

            {kanAvslutte && (
                <RammebehandlingAvslutt
                    behandlingId={behandling.id}
                    erRevurdering={true}
                    saksnummer={sak.saksnummer}
                    antallVisteAutomatiskOpprettedeGrunner={automatiskOpprettedeGrunner.length}
                    åpen={visAvslutt}
                    onClose={() => setVisAvslutt(false)}
                    onSuccess={() => {
                        setVisAvslutt(false);
                        navigateWithNotification(
                            personoversiktUrl(sak.saksnummer, PersonoversiktTab.ÅpneBehandlinger),
                            'Revurderingen er avsluttet',
                        );
                    }}
                />
            )}
        </>
    );
};
