import { ActionMenu, Loader } from '@navikt/ds-react';
import router from 'next/router';
import { ReactNode } from 'react';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { RevurderingResultat } from '~/lib/rammebehandling/typer/Revurdering';
import { SakId } from '~/lib/sak/SakTyper';
import { behandlingUrl } from '~/utils/urls';
import { useStartRevurdering } from './useStartRevurdering';

type Props = {
    sakId: SakId;
    revurderingType: RevurderingResultat.STANS | RevurderingResultat.OMGJØRING;
    behandlingsnavn: string;
    icon: ReactNode;
    disabled: boolean;
};

// Omgjøringen får først resultat og vedtak som omgjøres når saksbehandler velger det i behandlingen.
export const OpprettRevurderingMenyvalg = ({
    sakId,
    revurderingType,
    behandlingsnavn,
    icon,
    disabled,
}: Props) => {
    const { startRevurdering, startRevurderingLaster, startRevurderingError } =
        useStartRevurdering(sakId);

    return (
        <>
            <ActionMenu.Item
                onSelect={(e) => {
                    e.preventDefault();
                    startRevurdering({
                        revurderingType,
                        rammevedtakIdSomOmgjøres: null,
                    }).then((behandling) => {
                        if (behandling) {
                            router.push(behandlingUrl(behandling));
                        }
                    });
                }}
                icon={startRevurderingLaster ? <Loader size="xsmall" /> : icon}
                disabled={disabled || startRevurderingLaster}
            >
                {`Opprett ${behandlingsnavn}`}
            </ActionMenu.Item>
            {startRevurderingError && (
                <Infokort variant={'feil'} size={'small'}>
                    {`Kunne ikke opprette ${behandlingsnavn}: ${startRevurderingError.message}`}
                </Infokort>
            )}
        </>
    );
};
