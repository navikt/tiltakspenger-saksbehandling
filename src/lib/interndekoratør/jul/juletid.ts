export const JULEEFFEKTER_COOKIE_NAME = 'juleeffekter';

/** Julepynten vises fra 1. desember til og med tjuendedag jul (13. januar) */
export const erJuletid = (dato: Date = new Date()): boolean =>
    dato.getMonth() === 11 || (dato.getMonth() === 0 && dato.getDate() <= 13);

/** Snø og julelys er på som standard, og er bare av når saksbehandler har slått dem av */
export const juleeffekterErPå = (cookieVerdi: string | undefined): boolean =>
    cookieVerdi !== 'false';
