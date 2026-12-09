import { Checkbox, VStack } from '@navikt/ds-react';
import { MeldekortbehandlingSeksjon } from '~/lib/meldekort/meldekortbehandling/layout/MeldekortbehandlingSeksjon';
import { useMeldekortbehandling } from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContext';
import { useSak } from '~/lib/sak/SakContext';
import { SakProps } from '~/lib/sak/SakTyper';
import { useFetchJsonFraApi } from '~/utils/fetch/useFetchFraApi';
import { kanSaksbehandle } from '~/lib/saksbehandler/tilganger';
import { MeldekortbehandlingStatus } from '~/lib/meldekort/typer/Meldekortbehandling';
import { Separator } from '~/lib/_felles/separator/Separator';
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

    // Behandlingen kan bare samle meldekort før den er sendt til beslutning
    if (
        status !== MeldekortbehandlingStatus.KLAR_TIL_BEHANDLING &&
        status !== MeldekortbehandlingStatus.UNDER_BEHANDLING
    ) {
        return null;
    }

    return (
        <>
            <Separator />
            <MeldekortbehandlingSeksjon>
                <MeldekortbehandlingSeksjon.Høyre>
                    <VStack gap={'space-8'}>
                        <Checkbox
                            checked={erAkkumulator}
                            readOnly={!kanEndre || isMutating}
                            description={
                                'Meldekort fra bruker som ikke kan behandles automatisk, legges til i denne behandlingen så lenge den ikke er sendt til beslutning.'
                            }
                            onChange={(e) =>
                                trigger({ erAkkumulator: e.target.checked }).then(
                                    (oppdatertSak) => {
                                        if (oppdatertSak) {
                                            setSak(oppdatertSak);
                                        }
                                    },
                                )
                            }
                        >
                            {'Samle nye meldekort i denne behandlingen'}
                        </Checkbox>
                        {error && (
                            <Infokort variant={'feil'} header={'Kunne ikke endre innstillingen'}>
                                {`Feil: ${error.message} (kode ${error.status})`}
                            </Infokort>
                        )}
                    </VStack>
                </MeldekortbehandlingSeksjon.Høyre>
            </MeldekortbehandlingSeksjon>
        </>
    );
};
