import { Attestering, Attesteringsstatus } from '~/lib/behandling-felles/typer/Attestering';

export const attesteringTittel: Record<Attesteringsstatus, string> = {
    [Attesteringsstatus.SENDT_TIL_BESLUTNING]: 'Sendt til beslutning',
    [Attesteringsstatus.SENDT_TILBAKE]: 'Sendt tilbake',
    [Attesteringsstatus.GODKJENT]: 'Godkjent',
};

export const attesteringUtførtAvLabel: Record<Attesteringsstatus, string> = {
    [Attesteringsstatus.SENDT_TIL_BESLUTNING]: 'Saksbehandler',
    [Attesteringsstatus.SENDT_TILBAKE]: 'Beslutter',
    [Attesteringsstatus.GODKJENT]: 'Beslutter',
};

export const attesteringTekstLabel = ({ status: type }: Attestering): string =>
    type === Attesteringsstatus.SENDT_TIL_BESLUTNING
        ? 'Melding til beslutter'
        : 'Melding til saksbehandler';
