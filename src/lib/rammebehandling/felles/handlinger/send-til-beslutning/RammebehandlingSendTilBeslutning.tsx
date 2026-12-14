import { Button, Dialog, VStack } from '@navikt/ds-react';
import { ArrowRightIcon } from '@navikt/aksel-icons';
import { useState } from 'react';
import { useBehandling } from '../../../context/BehandlingContext';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { useNotification } from '~/lib/_felles/notifications/NotificationContext';
import { Rammebehandling } from '~/lib/rammebehandling/typer/Rammebehandling';
import { ValideringResultat } from '~/lib/rammebehandling/typer/Validering';
import { BehandlingValideringVarsler } from '~/lib/rammebehandling/felles/handlinger/varsler/BehandlingValideringVarsler';
import { useFetchJsonFraApi } from '~/utils/fetch/useFetchFraApi';
import { FetcherError } from '~/utils/fetch/fetch';
import { personoversiktUrl } from '~/utils/urls';
import {
    SendTilBeslutningBody,
    tilSendTilBeslutningBody,
} from '~/lib/behandling-felles/typer/Attestering';
import { MeldingTilBeslutterFelt } from '~/lib/behandling-felles/attestering/MeldingTilBeslutterFelt';

type Props = {
    behandling: Rammebehandling;
    valider: () => boolean;
    valideringResultat: ValideringResultat;
    disabled: boolean;
};

export const RammebehandlingSendTilBeslutning = ({
    behandling,
    valider,
    valideringResultat,
    disabled,
}: Props) => {
    const { navigateWithNotification } = useNotification();
    const { setBehandling } = useBehandling();

    const [åpen, setÅpen] = useState(false);
    const [meldingTilBeslutter, setMeldingTilBeslutter] = useState('');

    const { trigger, isMutating, error, reset } = useFetchJsonFraApi<
        Rammebehandling,
        SendTilBeslutningBody,
        FetcherError<Rammebehandling>
    >(`/sak/${behandling.sakId}/behandling/${behandling.id}/sendtilbeslutning`, 'POST', {
        throwOnError: true,
    });

    const sendTilBeslutning = () => {
        trigger(tilSendTilBeslutningBody(meldingTilBeslutter))
            .then((oppdatertBehandling) => {
                setBehandling(oppdatertBehandling);
                setÅpen(false);
                navigateWithNotification(
                    personoversiktUrl(behandling.saksnummer),
                    'Vedtaket er sendt til beslutning.',
                );
            })
            .catch((error: FetcherError<Rammebehandling>) => {
                if (error.data) {
                    setBehandling(error.data);
                }
            });
    };

    return (
        <>
            <Button
                variant={'primary'}
                icon={<ArrowRightIcon />}
                disabled={disabled}
                onClick={() => {
                    if (valider()) {
                        reset();
                        setÅpen(true);
                    }
                }}
            >
                {'Send til beslutter'}
            </Button>

            <Dialog open={åpen} onOpenChange={setÅpen}>
                <Dialog.Popup>
                    <Dialog.Header>
                        <strong>{'Send vedtaket til beslutning?'}</strong>
                    </Dialog.Header>

                    <Dialog.Body>
                        <VStack gap={'space-16'}>
                            <BehandlingValideringVarsler resultat={valideringResultat} />

                            <MeldingTilBeslutterFelt
                                verdi={meldingTilBeslutter}
                                onChange={setMeldingTilBeslutter}
                            />

                            {error && (
                                <Infokort
                                    variant={'feil'}
                                    header={'Feil ved send til beslutning'}
                                >{`Feil: ${error.message} (kode ${error.status})`}</Infokort>
                            )}
                        </VStack>
                    </Dialog.Body>

                    <Dialog.Footer>
                        <Button
                            variant={'primary'}
                            icon={<ArrowRightIcon />}
                            loading={isMutating}
                            onClick={sendTilBeslutning}
                        >
                            {'Send til beslutning'}
                        </Button>

                        <Dialog.CloseTrigger>
                            <Button variant={'secondary'}>{'Avbryt'}</Button>
                        </Dialog.CloseTrigger>
                    </Dialog.Footer>
                </Dialog.Popup>
            </Dialog>
        </>
    );
};
