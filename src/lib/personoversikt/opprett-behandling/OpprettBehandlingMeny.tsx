import { ActionMenu, Button } from '@navikt/ds-react';
import {
    ArrowsCirclepathIcon,
    ArrowRightIcon,
    ChevronDownIcon,
    CircleSlashIcon,
    FilePlusIcon,
    TasklistSaveIcon,
} from '@navikt/aksel-icons';
import { useRouter } from 'next/router';
import { useState } from 'react';
import {
    Rammebehandling,
    Rammebehandlingsstatus,
    Rammebehandlingstype,
} from '~/lib/rammebehandling/typer/Rammebehandling';
import { RevurderingResultat } from '~/lib/rammebehandling/typer/Revurdering';
import { Rammevedtak } from '~/lib/rammebehandling/typer/Rammevedtak';
import { SakId } from '~/lib/sak/SakTyper';
import { OpprettRevurderingMenyvalg } from '~/lib/personoversikt/opprett-behandling/opprett-revurdering/OpprettRevurderingMenyvalg';
import { OpprettMeldekortbehandlingMenyvalg } from '~/lib/personoversikt/opprett-behandling/opprett-meldekortbehandling/OpprettMeldekortbehandlingMenyvalg';
import { OpprettForlengelseModal } from '~/lib/personoversikt/opprett-behandling/opprett-revurdering/OpprettForlengelseModal';
import { useSaksbehandler } from '~/lib/saksbehandler/SaksbehandlerContext';
import { opprettKlageUrl, registrerSoknadUrl } from '~/utils/urls';
import { Saksnummer } from '~/lib/sak/Saksnummer';

type Props = {
    sakId: SakId;
    saksnummer: Saksnummer;
    behandlinger: Rammebehandling[];
    rammevedtak: Rammevedtak[];
    className?: string;
};

export const OpprettBehandlingMeny = ({
    sakId,
    saksnummer,
    behandlinger,
    rammevedtak,
    className,
}: Props) => {
    const router = useRouter();
    const { erSaksbehandler } = useSaksbehandler();

    const [forlengelseModalÅpen, setForlengelseModalÅpen] = useState(false);

    if (!erSaksbehandler) {
        return null;
    }

    const kanRevurdere = harVedtattSøknadsbehandling(behandlinger);
    const forlengbareVedtak = rammevedtak
        .filter((vedtak) => vedtak.gyldigeKommandoer.FORLENG)
        .toSorted((a, b) => b.opprettet.localeCompare(a.opprettet));

    return (
        <>
            <ActionMenu>
                <ActionMenu.Trigger>
                    <Button
                        variant={'tertiary'}
                        icon={<ChevronDownIcon aria-hidden />}
                        iconPosition={'right'}
                        className={className}
                    >
                        {'Opprett behandling'}
                    </Button>
                </ActionMenu.Trigger>
                <ActionMenu.Content>
                    <ActionMenu.Item
                        icon={<ArrowRightIcon aria-hidden />}
                        onSelect={() => setForlengelseModalÅpen(true)}
                        disabled={forlengbareVedtak.length === 0}
                    >
                        {'Opprett forlengelse'}
                    </ActionMenu.Item>

                    <OpprettRevurderingMenyvalg
                        sakId={sakId}
                        revurderingType={RevurderingResultat.STANS}
                        behandlingsnavn={'stans'}
                        icon={<CircleSlashIcon aria-hidden />}
                        disabled={!kanRevurdere}
                    />

                    <OpprettRevurderingMenyvalg
                        sakId={sakId}
                        revurderingType={RevurderingResultat.OMGJØRING}
                        behandlingsnavn={'omgjøring'}
                        icon={<ArrowsCirclepathIcon aria-hidden />}
                        disabled={!kanRevurdere}
                    />

                    <ActionMenu.Divider />

                    <OpprettMeldekortbehandlingMenyvalg
                        sakId={sakId}
                        saksnummer={saksnummer}
                        disabled={!kanRevurdere}
                    />

                    <ActionMenu.Divider />

                    <ActionMenu.Item
                        icon={<FilePlusIcon aria-hidden />}
                        onSelect={() => router.push(opprettKlageUrl(saksnummer))}
                    >
                        {'Registrer klage'}
                    </ActionMenu.Item>

                    <ActionMenu.Item
                        icon={<TasklistSaveIcon aria-hidden />}
                        onSelect={() => router.push(registrerSoknadUrl(saksnummer))}
                    >
                        {'Registrer søknad manuelt'}
                    </ActionMenu.Item>
                </ActionMenu.Content>
            </ActionMenu>

            <OpprettForlengelseModal
                sakId={sakId}
                forlengbareVedtak={forlengbareVedtak}
                åpen={forlengelseModalÅpen}
                setÅpen={setForlengelseModalÅpen}
            />
        </>
    );
};

const harVedtattSøknadsbehandling = (behandlingsoversikt: Rammebehandling[]) =>
    behandlingsoversikt.some(
        (behandling) =>
            behandling.type === Rammebehandlingstype.SØKNADSBEHANDLING &&
            behandling.status === Rammebehandlingsstatus.VEDTATT,
    );
