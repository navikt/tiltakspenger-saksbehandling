import { Button, Dialog } from '@navikt/ds-react';
import { Attestering } from '~/lib/behandling-felles/typer/Attestering';
import { OppsummeringAvAttestering } from '~/lib/behandling-felles/attestering/OppsummeringAvAttestering';

type Props = {
    attesteringer: Attestering[];
    åpen: boolean;
    onClose: () => void;
};

export const OppsummeringAvAttesteringerModal = ({ attesteringer, åpen, onClose }: Props) => {
    return (
        <Dialog open={åpen} onOpenChange={(nesteÅpen) => !nesteÅpen && onClose()}>
            <Dialog.Popup>
                <Dialog.Header>
                    <Dialog.Title>{'Attesteringer'}</Dialog.Title>
                </Dialog.Header>
                <Dialog.Body>
                    <OppsummeringAvAttestering attesteringer={attesteringer} />
                </Dialog.Body>
                <Dialog.Footer>
                    <Dialog.CloseTrigger>
                        <Button variant={'secondary'}>{'Lukk'}</Button>
                    </Dialog.CloseTrigger>
                </Dialog.Footer>
            </Dialog.Popup>
        </Dialog>
    );
};
