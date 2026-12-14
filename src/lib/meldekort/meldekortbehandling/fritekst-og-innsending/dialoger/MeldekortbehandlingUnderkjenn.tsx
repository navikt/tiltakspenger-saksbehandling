import { Button, Dialog, Textarea } from '@navikt/ds-react';
import { XMarkIcon } from '@navikt/aksel-icons';
import { useState } from 'react';
import { UnderkjennBody } from '~/lib/behandling-felles/typer/Attestering';
import { useFetchJsonFraApi } from '~/utils/fetch/useFetchFraApi';
import { useSak } from '~/lib/sak/SakContext';
import { useMeldekortbehandling } from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContext';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { useNotification } from '~/lib/_felles/notifications/NotificationContext';
import { personoversiktUrl } from '~/utils/urls';
import { PersonoversiktTab } from '~/lib/personoversikt/Personoversikt';
import { SakProps } from '~/lib/sak/SakTyper';

export const MeldekortbehandlingUnderkjenn = () => {
    const { sak } = useSak();
    const { id } = useMeldekortbehandling();
    const { navigateWithNotification } = useNotification();

    const [meldingTilSaksbehandler, setMeldingTilSaksbehandler] = useState('');

    const [valideringsfeil, setValideringsfeil] = useState<string | null>(null);

    const { trigger, error, isMutating } = useFetchJsonFraApi<SakProps, UnderkjennBody>(
        `/sak/${sak.sakId}/meldekort/${id}/underkjenn`,
        'POST',
    );

    const underkjenn = () => {
        const meldingTrimmed = meldingTilSaksbehandler.trim();

        if (meldingTrimmed === '') {
            setValideringsfeil('Melding til saksbehandler er påkrevd');
            return;
        }

        trigger({ meldingTilSaksbehandler: meldingTrimmed }).then((response) => {
            if (response) {
                navigateWithNotification(
                    personoversiktUrl(sak.saksnummer, PersonoversiktTab.Meldekort),
                    'Meldekortet er underkjent',
                );
            }
        });
    };

    return (
        <Dialog>
            <Dialog.Trigger>
                <Button variant={'secondary'} icon={<XMarkIcon />}>
                    {'Underkjenn'}
                </Button>
            </Dialog.Trigger>

            <Dialog.Popup>
                <Dialog.Header>
                    <strong>{'Underkjenn meldekortbehandlingen?'}</strong>
                </Dialog.Header>

                <Dialog.Body>
                    <Textarea
                        label={'Melding til saksbehandler'}
                        value={meldingTilSaksbehandler}
                        onChange={(event) => {
                            setMeldingTilSaksbehandler(event.target.value);

                            if (valideringsfeil) {
                                setValideringsfeil(null);
                            }
                        }}
                        error={valideringsfeil ?? undefined}
                    />

                    {error && (
                        <Infokort
                            variant={'feil'}
                            header={'Feil ved underkjenning'}
                        >{`Feil: ${error.message} (kode ${error.status})`}</Infokort>
                    )}
                </Dialog.Body>

                <Dialog.Footer>
                    <Button
                        variant={'primary'}
                        icon={<XMarkIcon />}
                        loading={isMutating}
                        onClick={underkjenn}
                    >
                        {'Underkjenn'}
                    </Button>

                    <Dialog.CloseTrigger>
                        <Button variant={'secondary'}>{'Avbryt'}</Button>
                    </Dialog.CloseTrigger>
                </Dialog.Footer>
            </Dialog.Popup>
        </Dialog>
    );
};
