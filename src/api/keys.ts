import type { Arguments } from 'swr';

/**
 * Every SWR cache key. A resource has one key wherever it is shown, so views share
 * its cached value and `mutate` reaches all of them. Two calls that request
 * different data must not share a key: put what differs into the key.
 */
type Query = Record<string, string | number | boolean | undefined>;

const list = (path: string) => (query?: Query) => query ? [path, query] as const : path;

export const keys = {
    info: '/api/v2/info',
    settings: '/api/v2/settings',
    updateHistory: '/api/v2/update/history',
    frontendStatus: '/api/v2/rpc/frontend.status',
    interfaces: '/api/v2/tools/interfaces',
    licenses: '/api/v2/tools/licenses',
    certificates: '/api/v2/certificates',
    subscriptions: '/api/v2/subscriptions',

    backup: {
        config: '/api/v2/backup/config',
        recovery: '/api/v2/backup/recovery',
        imports: '/api/v2/backup/recovery/imports',
        restore: '/api/v2/backup/recovery/restore',
    },
    shareFeeds: {
        list: '/api/v2/share-feeds',
        preview: (entries: string) => ['/api/v2/share-feeds/preview', entries] as const,
    },
    nodes: {
        active: '/api/v2/nodes/active',
        selected: '/api/v2/nodes/selected',
        groups: '/api/v2/nodes/groups',
        detail: (id: string) => ['/api/v2/nodes/detail', id] as const,
        list: (query: Query) => ['/api/v2/nodes/list', query] as const,
        statuses: (ids: string[]) => ['/api/v2/nodes/status', ...ids] as const,
        monitoring: '/api/v2/nodes/monitoring',
        peerTunnelPeers: (page: number) => ['/api/v2/nodes/peer-tunnel-peers', page] as const,
    },
    lanLink: {
        networks: '/api/v2/lan-link/networks',
        status: (nodeId: string) => ['/api/v2/lan-link/status', nodeId] as const,
        clients: (inboundId: string) => ['/api/v2/lan-link/clients', inboundId] as const,
    },
    selectors: {
        list: '/api/v2/outbound/selectors',
        references: (id: string) => ['/api/v2/outbound/selectors/references', id] as const,
        status: (id: string) => ['/api/v2/outbound/selectors/status', id] as const,
    },
    inbounds: {
        list: list('/api/v2/inbounds'),
        /** Every page, for pickers. */
        options: '/api/v2/inbounds/options',
        config: '/api/v2/inbounds/config',
        capabilities: '/api/v2/inbounds/capabilities',
        statuses: '/api/v2/inbounds/status',
        detail: (id: string) => ['/api/v2/inbounds/detail', id] as const,
        events: (id: string) => ['/api/v2/inbounds/events', id] as const,
    },
    resolvers: {
        list: (query: Query) => ['/api/v2/resolvers', query] as const,
        /** Every page, for pickers. */
        options: '/api/v2/resolvers/options',
        queryTypes: '/api/v2/resolvers/query-types',
        detail: (id: string) => ['/api/v2/resolvers/detail', id] as const,
    },
    resolver: {
        server: '/api/v2/resolver/server',
        cache: '/api/v2/resolver/cache',
        fakeDNS: '/api/v2/resolver/fakedns',
        responses: '/api/v2/resolver/responses',
        hosts: (query: Query) => ['/api/v2/resolver/hosts/entries', query] as const,
        fakeIP: (query: Query) => ['/api/v2/resolver/fakeip/entries', query] as const,
    },
    route: {
        config: '/api/v2/route/config',
        activation: '/api/v2/route/activation',
        geoipCountries: '/api/v2/route/geoip/countries',
        rules: (query: Query) => ['/api/v2/route/rules', query] as const,
        rule: (id: string) => ['/api/v2/route/rules/detail', id] as const,
        blockHistory: '/api/v2/route/rules/block-history',
        lists: (query: Query) => ['/api/v2/route/lists', query] as const,
        list: (name: string) => ['/api/v2/route/lists/detail', name] as const,
        /** Every page, for pickers. */
        listOptions: '/api/v2/route/lists/options',
        listConfig: '/api/v2/route/lists/config',
        registries: '/api/v2/route/registries',
        registryCatalogs: '/api/v2/route/registries/catalogs',
    },
    trafficControl: {
        config: '/api/v2/traffic-control',
        status: '/api/v2/traffic-control/status',
        bindings: (kind: string, page: number) => ['/api/v2/traffic-control/bindings', kind, page] as const,
    },
    gateway: {
        config: '/api/v2/gateway/config',
        status: '/api/v2/gateway/status',
        statistics: '/api/v2/gateway/statistics',
        ca: '/api/v2/gateway/ca',
    },
    connections: {
        /** The HTTP snapshot behind the live stream. */
        list: '/api/v2/connections',
        /** Polled by the statistics page. Apart from `list`, so the live view never starts from an old poll. */
        polled: ['/api/v2/connections', 'polled'] as const,
        total: '/api/v2/connections/total',
        statistics: '/api/v2/connections/statistics',
        history: '/api/v2/connections/history',
        failed: '/api/v2/connections/failed-history',
        traffic: (range: string) => ['/api/v2/connections/traffic', range] as const,
        telemetry: (durationMs: number, limit: number) => ['/api/v2/connections/telemetry', durationMs, limit] as const,
    },
    dnsHistory: {
        list: (filter: string, anchor: number, page: number) => ['/api/v2/dns/history', filter, anchor, page] as const,
        /** The newest records, for the topology. */
        recent: '/api/v2/dns/history/recent',
        detail: (id: string | number) => ['/api/v2/dns/history/get', id] as const,
        stats: (range: string, anchor: number) => ['/api/v2/dns/history/stats', range, anchor] as const,
        settings: '/api/v2/dns/history/settings',
    },
    systemNetwork: {
        config: '/api/v2/system-network/config',
        status: '/api/v2/system-network/status',
        interfaces: '/api/v2/system-network/interfaces',
        routes: '/api/v2/system-network/routes',
        outbound: '/api/v2/system-network/outbound',
        protection: '/api/v2/system-network/protection',
        protectionRules: '/api/v2/system-network/protection/rules',
        preview: (routes: string) => ['/api/v2/system-network/preview', routes] as const,
    },
    android: {
        app: 'android/app',
        apps: 'android/apps',
        capabilities: 'android/capabilities',
        privacy: 'android/privacy',
        routes: 'android/routes',
        settings: 'android/settings',
        status: 'android/status',
        update: 'android/update',
    },
    /** Identity data belongs to one signed-in session: pass `authScope()` first. */
    auth: {
        users: (scope: string) => [scope, 'auth/users'] as const,
        groups: (scope: string) => [scope, 'auth/groups'] as const,
        passkeys: (scope: string) => [scope, 'auth/passkeys'] as const,
        sessions: (scope: string) => [scope, 'auth/sessions'] as const,
        tokens: (scope: string, owner: string) => [scope, 'auth/tokens', owner] as const,
        proxyCredentials: (scope: string, owner: string) => [scope, 'auth/proxy-credentials', owner] as const,
        upstreamCredentials: (scope: string) => [scope, 'auth/upstream-credentials'] as const,
        secretIsolation: (scope: string) => [scope, 'auth/secret-isolation'] as const,
        roles: (scope: string) => [scope, 'auth/roles'] as const,
        permissions: (scope: string) => [scope, 'auth/permissions'] as const,
        roleAssignment: (scope: string, owner: string) => [scope, 'auth/role-assignment', owner] as const,
        oauthLinks: (scope: string) => [scope, 'auth/oauth/links'] as const,
        oauthProviders: (scope: string) => [scope, 'auth/oauth/providers'] as const,
        oauthSettings: (scope: string) => [scope, 'auth/oauth/settings'] as const,
        oauthOwnGrants: (scope: string) => [scope, 'auth/oauth-server/grants', 'own'] as const,
        oauthAllGrants: (scope: string) => [scope, 'auth/oauth-server/grants', 'all'] as const,
        oauthGrantTokens: (scope: string, grant: string) => [scope, 'auth/oauth-server/tokens', grant] as const,
        oauthOverview: (scope: string) => [scope, 'auth/oauth-server'] as const,
        oauthClients: (scope: string) => [scope, 'auth/oauth-server/clients'] as const,
        configurationChanges: (scope: string) => [scope, 'auth/configuration-changes'] as const,
        configurationTargets: (scope: string) => [scope, 'auth/configuration-targets'] as const,
        resources: (scope: string) => [scope, 'auth/resources'] as const,
        resourceStatus: (scope: string) => [scope, 'auth/resources/status'] as const,
        resourceUsage: (scope: string, owner: string) => [scope, 'auth/usage/resources', owner] as const,
        resourceAlerts: (scope: string, owner: string, before: string | number) => [scope, 'auth/usage/resource-alerts', owner, before] as const,
        trafficAccess: (scope: string) => [scope, 'auth/traffic-access'] as const,
        trafficAccessStatus: (scope: string) => [scope, 'auth/traffic-access/status'] as const,
        usage: (scope: string, ...query: (string | number)[]) => [scope, 'auth/usage', ...query] as const,
        usageAudit: (scope: string, ...query: (string | number)[]) => [scope, 'auth/usage/audit', ...query] as const,
        usageOwners: (scope: string) => [scope, 'auth/usage/owners'] as const,
        usageRetention: (scope: string) => [scope, 'auth/usage/settings'] as const,
        auditPage: (scope: string, query: string) => [scope, 'auth/events', query] as const,
        auditSettings: (scope: string) => [scope, 'auth/events/settings'] as const,
        auditStatus: (scope: string) => [scope, 'auth/events/status'] as const,
    },
};

/** Matches a resource path and everything below it, for `mutate`, whether the key is a string or a tuple. */
export const under = (path: string) => (key?: Arguments): boolean => {
    const own = Array.isArray(key) ? key[0] : key;
    return typeof own === 'string' && (own === path || own.startsWith(`${path}/`));
};
