import { HStack, VStack } from '@navikt/ds-react';
import { useState } from 'react';
import { Rammebehandling } from '~/lib/rammebehandling/typer/Rammebehandling';
import { useBehandlingValidering } from '~/lib/rammebehandling/context/BehandlingValideringContext';
import { BehandlingLagreKnapp } from '~/lib/rammebehandling/felles/handlinger/lagre/BehandlingLagreKnapp';
import { useRammebehandlingLagring } from '~/lib/rammebehandling/felles/handlinger/lagre/RammebehandlingLagringProvider';
import { RammebehandlingSendTilBeslutning } from '~/lib/rammebehandling/felles/handlinger/send-til-beslutning/RammebehandlingSendTilBeslutning';
import { BehandlingValideringVarsler } from '~/lib/rammebehandling/felles/handlinger/varsler/BehandlingValideringVarsler';
import {
    BehandlingLagringResultat,
    BehandlingLagringVarsler,
} from '~/lib/rammebehandling/felles/handlinger/varsler/BehandlingLagringVarsler';

type Props = {
    behandling: Rammebehandling;
};

export const RammebehandlingSaksbehandlerHandlinger = ({ behandling }: Props) => {
    const { valideringResultat, setValideringResultat } = useBehandlingValidering();

    const [lagringResultat, setLagringResultat] = useState<BehandlingLagringResultat>('ok');

    const { dto, isDirty, valider } = useRammebehandlingLagring();

    const validerOgHentDTO = () => {
        const valideringResultat = valider('lagring');
        setValideringResultat(valideringResultat);
        return valideringResultat.errors.length === 0 ? dto : null;
    };

    const validerTilBeslutning = () => {
        const valideringResultat = valider('tilBeslutning');
        setValideringResultat(valideringResultat);
        return valideringResultat.errors.length === 0;
    };

    return (
        <VStack gap={'space-16'}>
            <VStack gap={'space-8'}>
                <BehandlingValideringVarsler resultat={valideringResultat} />
                <BehandlingLagringVarsler isDirty={isDirty} resultat={lagringResultat} />
            </VStack>

            <HStack gap={'space-16'} justify={'end'}>
                <BehandlingLagreKnapp
                    behandling={behandling}
                    hentVedtakDTO={validerOgHentDTO}
                    onSuccess={() => {
                        setLagringResultat('ok');
                    }}
                    onError={(error) => {
                        setLagringResultat(error);
                    }}
                />
                <RammebehandlingSendTilBeslutning
                    behandling={behandling}
                    valider={validerTilBeslutning}
                    valideringResultat={valideringResultat}
                    disabled={valideringResultat.errors.length > 0 || isDirty}
                />
            </HStack>
        </VStack>
    );
};
