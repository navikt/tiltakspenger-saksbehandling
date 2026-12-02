import { Heading } from '@navikt/ds-react';
import { Separator } from '~/lib/_felles/separator/Separator';
import { BehandlingBeregningOgSimulering } from '~/lib/rammebehandling/felles/beregning-og-simulering/BehandlingBeregningOgSimulering';
import { BegrunnelseVilkårsvurdering } from '~/lib/rammebehandling/felles/begrunnelse-vilkårsvurdering/BegrunnelseVilkårsvurdering';
import { BehandlingPrioritering } from '~/lib/rammebehandling/felles/prioritering/BehandlingPrioritering';
import { useRevurderingForlengelseSkjema } from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';
import { ForlengelsePeriodeVelger } from '~/lib/rammebehandling/revurdering/forlengelse/periode/ForlengelsePeriodeVelger';
import { ForlengelseBarnetillegg } from '~/lib/rammebehandling/revurdering/forlengelse/barnetillegg/ForlengelseBarnetillegg';
import { RevurderingForlengelseBrev } from '~/lib/rammebehandling/revurdering/forlengelse/brev/RevurderingForlengelseBrev';
import { RevurderingForlengelseHandlinger } from '~/lib/rammebehandling/revurdering/forlengelse/handlinger/RevurderingForlengelseHandlinger';
import { useRevurderingBehandling } from '~/lib/rammebehandling/context/BehandlingContext';
import { RevurderingAutomatiskOpprettetGrunn } from '~/lib/rammebehandling/revurdering/felles/automatisk-opprettet-grunn/RevurderingAutomatiskOpprettetGrunn';

export const RevurderingForlengelseVedtak = () => {
    const { behandling } = useRevurderingBehandling();
    const { innvilgelse } = useRevurderingForlengelseSkjema();

    const { automatiskOpprettedeGrunner, manueltBehandlesGrunner } = behandling;

    return (
        <>
            <Heading size={'medium'} level={'1'} spacing={true}>
                {'Forlengelse av innvilgelse'}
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
            <ForlengelsePeriodeVelger />
            <Separator />
            <BegrunnelseVilkårsvurdering />
            {innvilgelse.harValgtPeriode && (
                <>
                    <Separator />
                    <ForlengelseBarnetillegg />
                    <Separator />
                    <RevurderingForlengelseBrev />
                    <BehandlingBeregningOgSimulering />
                </>
            )}
            <Separator />
            <BehandlingPrioritering />
            <Separator />
            <RevurderingForlengelseHandlinger />
        </>
    );
};
