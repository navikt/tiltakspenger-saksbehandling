import { BodyShort, Switch, VStack } from '@navikt/ds-react';
import { MeldekortbehandlingSeksjon } from '~/lib/meldekort/meldekortbehandling/layout/MeldekortbehandlingSeksjon';
import { useMeldekortbehandling } from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContext';
import { useSak } from '~/lib/sak/SakContext';
import { SakProps } from '~/lib/sak/SakTyper';
import { useFetchJsonFraApi } from '~/utils/fetch/useFetchFraApi';
import { kanSaksbehandle } from '~/lib/saksbehandler/tilganger';
import { MeldekortbehandlingStatus } from '~/lib/meldekort/typer/Meldekortbehandling';
import { Infokort } from '~/lib/_felles/infokort/Infokort';

export const MeldekortbehandlingAkkumulator = () => {
    const { sak, setSak } = useSak();
    const meldekortbehandling = useMeldekortbehandling();
    const { id, erAkkumulator, status } = meldekortbehandling;

    const kanEndre =
        kanSaksbehandle(meldekortbehandling) &&
        status === MeldekortbehandlingStatus.UNDER_BEHANDLING;

    const { trigger, error, isMutating } = useFetchJsonFraApi<SakProps, { erAkkumulator: boolean }>(
        `/sak/${sak.sakId}/meldekort/${id}/akkumulator`,
        'PATCH',
    );

    return (
        <MeldekortbehandlingSeksjon>
            <MeldekortbehandlingSeksjon.Høyre>
                <VStack gap={'space-8'}>
                    <Switch
                        checked={erAkkumulator}
                        readOnly={!kanEndre}
                        loading={isMutating}
                        onChange={(e) =>
                            trigger({ erAkkumulator: e.target.checked }).then((oppdatertSak) => {
                                if (oppdatertSak) {
                                    setSak(oppdatertSak);
                                }
                            })
                        }
                    >
                        {'Samle nye meldekort i denne behandlingen'}
                    </Switch>
                    <BodyShort size={'small'}>
                        {
                            'Meldekort fra bruker som ikke kan behandles automatisk, legges til i denne behandlingen så lenge den ikke er sendt til beslutning.'
                        }
                    </BodyShort>
                    {error && (
                        <Infokort variant={'feil'} header={'Kunne ikke endre innstillingen'}>
                            {`Feil: ${error.message} (kode ${error.status})`}
                        </Infokort>
                    )}
                </VStack>
            </MeldekortbehandlingSeksjon.Høyre>
        </MeldekortbehandlingSeksjon>
    );
};
