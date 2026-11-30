import {
    ArrowsCirclepathIcon,
    CalendarIcon,
    CurrencyExchangeIcon,
    FileTextIcon,
    GavelIcon,
    PersonFillIcon,
} from '@navikt/aksel-icons';
import { ComponentType, SVGProps } from 'react';
import { BENK_MINE_TAB, BenkSideTab, BenkTab } from './typer/tabs';

/** Ikonet som vises foran fanenavnet i benken. */
export const benkFaneIkoner: Record<BenkSideTab, ComponentType<SVGProps<SVGSVGElement>>> = {
    [BENK_MINE_TAB]: PersonFillIcon,
    [BenkTab.SØKNADER]: FileTextIcon,
    [BenkTab.REVURDERINGER]: ArrowsCirclepathIcon,
    [BenkTab.MELDEKORT]: CalendarIcon,
    [BenkTab.KLAGE]: GavelIcon,
    [BenkTab.TILBAKEKREVING]: CurrencyExchangeIcon,
};
