import { ActionMenu, Loader } from '@navikt/ds-react';
import { TasklistIcon } from '@navikt/aksel-icons';
import { useRouter } from 'next/router';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { useOpprettMeldekortbehandling } from '~/lib/meldekort/utils/useOpprettMeldekortbehandling';
import { SakId } from '~/lib/sak/SakTyper';
import { Saksnummer } from '~/lib/sak/Saksnummer';
import { meldekortbehandlingUrl } from '~/utils/urls';

type Props = {
    sakId: SakId;
    saksnummer: Saksnummer;
    disabled: boolean;
};

// Behandlingen opprettes uten meldeperioder, og saksbehandler legger dem til i behandlingen.
export const OpprettMeldekortbehandlingMenyvalg = ({ sakId, saksnummer, disabled }: Props) => {
    const router = useRouter();
    const {
        opprettMeldekortbehandling,
        opprettMeldekortbehandlingLaster,
        opprettMeldekortbehandlingError,
    } = useOpprettMeldekortbehandling(sakId);

    return (
        <>
            <ActionMenu.Item
                onSelect={(e) => {
                    e.preventDefault();
                    opprettMeldekortbehandling({ kjedeIder: [] }).then((meldekortbehandling) => {
                        if (meldekortbehandling) {
                            router.push(meldekortbehandlingUrl(saksnummer, meldekortbehandling.id));
                        }
                    });
                }}
                icon={
                    opprettMeldekortbehandlingLaster ? (
                        <Loader size="xsmall" />
                    ) : (
                        <TasklistIcon aria-hidden />
                    )
                }
                disabled={disabled || opprettMeldekortbehandlingLaster}
            >
                {'Opprett meldekortbehandling'}
            </ActionMenu.Item>
            {opprettMeldekortbehandlingError && (
                <Infokort variant={'feil'} size={'small'}>
                    {`Kunne ikke opprette meldekortbehandling: ${opprettMeldekortbehandlingError.message}`}
                </Infokort>
            )}
        </>
    );
};
