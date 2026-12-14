import { SladdbarVerdi } from '~/types/SladdetVerdi';
import { Nullable } from '~/types/UtilTypes';
import { Tidspunkt } from '~/types/DatoTid';

export type Attestering = {
    id: string;
    status: Attesteringsstatus;
    utførtAv: string;
    tidspunkt: Tidspunkt;
    tekst: SladdbarVerdi<Nullable<string>>;
};

export enum Attesteringsstatus {
    GODKJENT = 'GODKJENT',
    SENDT_TILBAKE = 'SENDT_TILBAKE',
    SENDT_TIL_BESLUTNING = 'SENDT_TIL_BESLUTNING',
}

export type SendTilBeslutningBody = {
    meldingTilBeslutter: Nullable<string>;
};

export const tilSendTilBeslutningBody = (meldingTilBeslutter: string): SendTilBeslutningBody => ({
    meldingTilBeslutter: meldingTilBeslutter.trim() || null,
});

export type UnderkjennBody = {
    meldingTilSaksbehandler: string;
};
