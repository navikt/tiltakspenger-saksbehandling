import { MeldekortbehandlingBegrunnelseOgBrev } from '~/lib/meldekort/meldekortbehandling/fritekst-og-innsending/begrunnelse-og-brev/MeldekortbehandlingBegrunnelseOgBrev';
import { MeldekortbehandlingSendOgGodkjenn } from '~/lib/meldekort/meldekortbehandling/send-inn/MeldekortbehandlingSendOgGodkjenn';
import { Separator } from '~/lib/_felles/separator/Separator';
import { useMeldekortbehandling } from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContext';
import { kanSaksbehandle } from '~/lib/saksbehandler/tilganger';
import { MeldeperiodebehandlingType } from '~/lib/meldekort/typer/Meldekortbehandling';
import { MeldekortbehandlingKorrigeringUtfall } from '~/lib/meldekort/meldekortbehandling/fritekst-og-innsending/korrigering-utfall/MeldekortbehandlingKorrigeringUtfall';
import { MeldekortbehandlingBrukersMeldekort } from '~/lib/meldekort/meldekortbehandling/fritekst-og-innsending/brukers-meldekort/MeldekortbehandlingBrukersMeldekort';
import { MeldekortbehandlingPrioritering } from '~/lib/meldekort/meldekortbehandling/fritekst-og-innsending/prioritering/MeldekortbehandlingPrioritering';
import { MeldekortbehandlingAkkumulator } from '~/lib/meldekort/meldekortbehandling/fritekst-og-innsending/akkumulator/MeldekortbehandlingAkkumulator';

export const MeldekortbehandlingFritekstOgSendInn = () => {
    const meldekortbehandling = useMeldekortbehandling();
    const { meldeperioder, simulertBeregning } = meldekortbehandling;

    const harKorrigering = meldeperioder.some(
        (it) => it.type === MeldeperiodebehandlingType.KORRIGERING,
    );

    const skalViseUtfallVarsel =
        !!simulertBeregning && harKorrigering && kanSaksbehandle(meldekortbehandling);

    return (
        <>
            {skalViseUtfallVarsel && (
                <>
                    <MeldekortbehandlingKorrigeringUtfall simulertBeregning={simulertBeregning} />
                    <Separator />
                </>
            )}
            {/*
                Seksjonene som kan skjules, tegner selv skillelinjen mot seksjonene som alltid vises.
                Da forsvinner skillelinjen sammen med seksjonen.
            */}
            <MeldekortbehandlingBrukersMeldekort />
            <MeldekortbehandlingBegrunnelseOgBrev />
            <Separator />
            <MeldekortbehandlingPrioritering />
            <MeldekortbehandlingAkkumulator />
            <MeldekortbehandlingSendOgGodkjenn />
        </>
    );
};
