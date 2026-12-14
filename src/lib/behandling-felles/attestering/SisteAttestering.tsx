import { useState } from 'react';
import { Button, VStack } from '@navikt/ds-react';
import { Attestering, Attesteringsstatus } from '~/lib/behandling-felles/typer/Attestering';
import { Infokort, InfokortVariant } from '~/lib/_felles/infokort/Infokort';
import { AttesteringVisning } from '~/lib/behandling-felles/attestering/OppsummeringAvAttestering';
import { OppsummeringAvAttesteringerModal } from '~/lib/behandling-felles/attestering/OppsummeringAvAttesteringerModal';

type Props = {
    attesteringer: Attestering[];
};

export const SisteAttestering = ({ attesteringer }: Props) => {
    const [visHistorikk, setVisHistorikk] = useState(false);
    const siste = attesteringer.at(-1);

    if (!siste) {
        return null;
    }

    return (
        <Infokort variant={variant[siste.status]} header={overskrift[siste.status]} size={'small'}>
            <VStack gap={'space-8'} align={'start'}>
                <AttesteringVisning hendelse={siste} />
                <Button
                    type={'button'}
                    variant={'tertiary'}
                    size={'xsmall'}
                    onClick={() => setVisHistorikk(true)}
                >
                    {'Se hele historikken'}
                </Button>
            </VStack>
            <OppsummeringAvAttesteringerModal
                attesteringer={attesteringer}
                åpen={visHistorikk}
                onClose={() => setVisHistorikk(false)}
            />
        </Infokort>
    );
};

const variant: Record<Attesteringsstatus, InfokortVariant> = {
    [Attesteringsstatus.SENDT_TIL_BESLUTNING]: 'info',
    [Attesteringsstatus.SENDT_TILBAKE]: 'advarsel',
    [Attesteringsstatus.GODKJENT]: 'suksess',
};

const overskrift: Record<Attesteringsstatus, string> = {
    [Attesteringsstatus.SENDT_TIL_BESLUTNING]: 'Sendt til beslutning',
    [Attesteringsstatus.SENDT_TILBAKE]: 'Behandlingen er underkjent av beslutter',
    [Attesteringsstatus.GODKJENT]: 'Godkjent av beslutter',
};
