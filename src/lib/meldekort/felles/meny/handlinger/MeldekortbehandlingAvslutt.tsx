import { Button, Checkbox, Dialog, Textarea, VStack } from '@navikt/ds-react';
import { TrashIcon } from '@navikt/aksel-icons';
import { useRef, useState } from 'react';
import { useFetchJsonFraApi } from '~/utils/fetch/useFetchFraApi';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { SakId, SakProps } from '~/lib/sak/SakTyper';
import { MeldekortbehandlingProps } from '~/lib/meldekort/typer/Meldekortbehandling';
import { BrukersMeldekortForMeldeperiode } from '~/lib/meldekort/felles/brukers-meldekort/BrukersMeldekortForMeldeperiode';

type AvbrytBody = {
    begrunnelse: string;
    markerMeldekortSomBehandlet: boolean;
};

type Props = {
    meldekortbehandling: MeldekortbehandlingProps;
    sakId: SakId;
    åpen: boolean;
    onClose: () => void;
    onSuccess: (oppdatertSak: SakProps) => void;
};

export const MeldekortbehandlingAvslutt = ({
    meldekortbehandling,
    sakId,
    åpen,
    onClose,
    onSuccess,
}: Props) => {
    const begrunnelseRef = useRef<HTMLTextAreaElement>(null);
    const [valideringsfeil, setValideringsfeil] = useState<string | null>(null);
    const [markerMeldekortSomBehandlet, setMarkerMeldekortSomBehandlet] = useState(true);

    const meldeperioderMedBrukersMeldekort = meldekortbehandling.meldeperioder.filter(
        (meldeperiode) => meldeperiode.brukersMeldekortIder.length > 0,
    );

    const { trigger, error, isMutating } = useFetchJsonFraApi<SakProps, AvbrytBody>(
        `/sak/${sakId}/meldekort/${meldekortbehandling.id}/avbryt`,
        'POST',
    );

    const avslutt = () => {
        const begrunnelseTrimmet = begrunnelseRef?.current?.value.trim();
        if (!begrunnelseTrimmet) {
            setValideringsfeil('Du må fylle ut en begrunnelse');
            return;
        }

        trigger({ begrunnelse: begrunnelseTrimmet, markerMeldekortSomBehandlet }).then(
            (oppdatertSak) => {
                if (oppdatertSak) {
                    onSuccess(oppdatertSak);
                }
            },
        );
    };

    return (
        <Dialog open={åpen} onOpenChange={(nesteÅpen) => !nesteÅpen && onClose()}>
            <Dialog.Popup>
                <Dialog.Header>
                    <strong>{'Avslutt meldekortbehandlingen?'}</strong>
                </Dialog.Header>

                <Dialog.Body>
                    {meldeperioderMedBrukersMeldekort.length > 0 && (
                        <VStack gap={'space-8'} marginBlock={'space-16'}>
                            <Checkbox
                                checked={markerMeldekortSomBehandlet}
                                onChange={() =>
                                    setMarkerMeldekortSomBehandlet(!markerMeldekortSomBehandlet)
                                }
                            >
                                {'Marker meldekortene fra bruker som behandlet'}
                            </Checkbox>

                            <VStack gap={'space-12'}>
                                {meldeperioderMedBrukersMeldekort.map((meldeperiode) => (
                                    <BrukersMeldekortForMeldeperiode
                                        meldeperiode={meldeperiode}
                                        key={meldeperiode.kjedeId}
                                    />
                                ))}
                            </VStack>
                        </VStack>
                    )}

                    <Textarea
                        label={'Hvorfor avsluttes behandlingen? (obligatorisk)'}
                        maxLength={500}
                        onChange={() => {
                            if (valideringsfeil) {
                                setValideringsfeil(null);
                            }
                        }}
                        error={valideringsfeil ?? undefined}
                        ref={begrunnelseRef}
                    />

                    {error && (
                        <Infokort
                            variant={'feil'}
                            header={'Feil ved avslutning'}
                        >{`Feil: ${error.message} (kode ${error.status})`}</Infokort>
                    )}
                </Dialog.Body>

                <Dialog.Footer>
                    <Button
                        variant={'primary'}
                        data-color={'danger'}
                        icon={<TrashIcon aria-hidden />}
                        loading={isMutating}
                        onClick={avslutt}
                    >
                        {'Avslutt behandling'}
                    </Button>

                    <Dialog.CloseTrigger>
                        <Button variant={'secondary'}>{'Ikke avslutt behandling'}</Button>
                    </Dialog.CloseTrigger>
                </Dialog.Footer>
            </Dialog.Popup>
        </Dialog>
    );
};
