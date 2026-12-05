import { ActionMenu, Button } from '@navikt/ds-react';
import {
    ArrowsCirclepathIcon,
    ChevronDownIcon,
    CircleSlashIcon,
    FilePlusIcon,
    TasklistSaveIcon,
} from '@navikt/aksel-icons';
import { useRouter } from 'next/router';
import {
    Rammebehandling,
    Rammebehandlingsstatus,
    Rammebehandlingstype,
} from '~/lib/rammebehandling/typer/Rammebehandling';
import { RevurderingResultat } from '~/lib/rammebehandling/typer/Revurdering';
import { SakId } from '~/lib/sak/SakTyper';
import { OpprettRevurderingMenyvalg } from '~/lib/personoversikt/opprett-behandling/opprett-revurdering/OpprettRevurderingMenyvalg';
import { useSaksbehandler } from '~/lib/saksbehandler/SaksbehandlerContext';
import { opprettKlageUrl, registrerSoknadUrl } from '~/utils/urls';
import { Saksnummer } from '~/lib/sak/Saksnummer';

type Props = {
    sakId: SakId;
    saksnummer: Saksnummer;
    behandlinger: Rammebehandling[];
    className?: string;
};

export const OpprettBehandlingMeny = ({ sakId, saksnummer, behandlinger, className }: Props) => {
    const router = useRouter();
    const { erSaksbehandler } = useSaksbehandler();

    if (!erSaksbehandler) {
        return null;
    }

    const kanRevurdere = harVedtattSøknadsbehandling(behandlinger);

    return (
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
            </ActionMenu.Content>
        </ActionMenu>
    );
};

const harVedtattSøknadsbehandling = (behandlingsoversikt: Rammebehandling[]) =>
    behandlingsoversikt.some(
        (behandling) =>
            behandling.type === Rammebehandlingstype.SØKNADSBEHANDLING &&
            behandling.status === Rammebehandlingsstatus.VEDTATT,
    );
