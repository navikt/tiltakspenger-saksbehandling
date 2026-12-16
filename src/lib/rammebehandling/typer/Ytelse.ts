import { Periode } from '~/types/Periode';
import { Nullable } from '~/types/UtilTypes';

export type Ytelse = {
    ytelsetype: string;
    kildetekst: Nullable<string>;
    perioder: Periode[];
};
