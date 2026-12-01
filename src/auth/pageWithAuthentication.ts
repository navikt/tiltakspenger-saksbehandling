import {
    GetServerSidePropsContext,
    GetServerSideProps,
    NextApiRequest,
    NextApiResponse,
} from 'next';
import { logger } from '@navikt/next-logger';
import { validerToken } from '~/auth/tokens';
import { fetchSaksbehandler } from '~/utils/fetch/fetch-server';
import { FetcherError } from '~/utils/fetch/fetch';
import { JULEEFFEKTER_COOKIE_NAME, juleeffekterErPå } from '~/lib/interndekoratør/jul/juletid';

const LOGIN_API_URL = `${process.env.WONDERWALL_ORIGIN || ''}/oauth2/login`;

/**
 * Inspirert av løsningen til sykepenger: https://github.com/navikt/sykmeldinger/pull/548/files
 */

const defaultProps = {
    deployEnv: process.env.NAIS_CLUSTER_NAME ?? null,
    gosysUrl: process.env.GOSYS_URL ?? null,
    modiaPersonoversiktUrl: process.env.MODIA_PERSONOVERSIKT_URL ?? null,
};

const defaultGetServerSideProps: GetServerSideProps = async () => ({ props: {} });

type ApiHandler = (req: NextApiRequest, res: NextApiResponse) => Promise<unknown> | unknown;

/**
 * Brukes for å autentisere Next.JS pages. Forutsetter at applikasjonen ligger bak
 * Wonderwall (https://doc.nais.io/security/auth/idporten/sidecar/). Vil automatisk omdirigere til innlogging dersom
 * Wonderwall-cookie mangler.
 */

export const pageWithAuthentication = (
    getServerSideProps: GetServerSideProps = defaultGetServerSideProps,
) => {
    return async (context: GetServerSidePropsContext) => {
        const token = await validerToken(context.req);

        if (!token) {
            return {
                redirect: {
                    destination: `${LOGIN_API_URL}?redirect=${context.resolvedUrl}`,
                    permanent: false,
                },
            };
        }

        const [saksbehandler, serverSidePropsResult] = await Promise.all([
            // TODO: vi kan få data for innlogget saksbehandler fra obo-tokenet, så trenger egentlig ikke dette kallet
            fetchSaksbehandler(context.req).catch((e) => {
                logger.error(`Feil under henting av saksbehandler - ${e}`);
                return null;
            }),
            getServerSideProps(context).catch((e) => {
                if (e instanceof FetcherError && e.status === 403) {
                    context.res.statusCode = 403;
                    return { props: { ingenTilgang: e.message } };
                }
                throw e;
            }),
        ]);

        return {
            ...serverSidePropsResult,
            props: {
                ...defaultProps,
                ...(serverSidePropsResult && 'props' in serverSidePropsResult
                    ? serverSidePropsResult.props
                    : {}),
                saksbehandler,
                juleeffekter: juleeffekterErPå(context.req.cookies[JULEEFFEKTER_COOKIE_NAME]),
            },
        };
    };
};

/**
 * Brukes for å autentisere api requests. Forutsetter at applikasjonen ligger bak
 * Wonderwall (https://doc.nais.io/security/auth/idporten/sidecar/).
 */
export const withAuthenticatedApi = (handler: ApiHandler): ApiHandler => {
    return async function withBearerTokenHandler(req, res, ...rest) {
        const token = await validerToken(req);
        if (!token) {
            res.status(401).json({ message: 'Ingen tilgang' });
            return;
        }

        return handler(req, res, ...rest);
    };
};
