import { keys } from './keys';
import { requestJSON } from './client';
import { normalizeSystemNetworkConfig, type SystemNetworkConfig, type SystemNetworkInterfaces, type SystemNetworkPreview, type SystemNetworkSaveResult, type SystemNetworkStatus, type SystemRoutes, type OutboundRouting, type ProtectionRules, type ProtectionSettings, type ProtectionStatus } from '@/contract/system-network';

export async function getSystemNetworkConfig(): Promise<SystemNetworkConfig> {
    return normalizeSystemNetworkConfig(await requestJSON<SystemNetworkConfig>('GET', keys.systemNetwork.config));
}

/** Saving returns the saved configuration and the status after applying it; a save can succeed while applying fails. */
export async function putSystemNetworkConfig(config: SystemNetworkConfig): Promise<SystemNetworkSaveResult> {
    const result = await requestJSON<SystemNetworkSaveResult>('PUT', keys.systemNetwork.config, config);
    return { ...result, config: normalizeSystemNetworkConfig(result.config) };
}

export function getSystemNetworkStatus(): Promise<SystemNetworkStatus> {
    return requestJSON<SystemNetworkStatus>('GET', keys.systemNetwork.status);
}

export function getSystemNetworkInterfaces(): Promise<SystemNetworkInterfaces> {
    return requestJSON<SystemNetworkInterfaces>('GET', keys.systemNetwork.interfaces);
}

export function previewSystemNetwork(config: SystemNetworkConfig): Promise<SystemNetworkPreview> {
    return requestJSON<SystemNetworkPreview>('POST', '/api/v2/system-network/preview', config);
}

/** The operating system's routing table, with the routes Yuhaiin owns marked. */
export function getSystemNetworkRoutes(): Promise<SystemRoutes> {
    return requestJSON<SystemRoutes>('GET', keys.systemNetwork.routes);
}

/** How Yuhaiin's own outbound sockets stay out of its TUN and which interfaces they use. Read-only. */
export function getSystemNetworkOutbound(): Promise<OutboundRouting> {
    return requestJSON<OutboundRouting>('GET', keys.systemNetwork.outbound);
}

/** Network Protection (kill switch). The status is read from the operating system, not from saved settings. */
export function getNetworkProtection(): Promise<ProtectionStatus> {
    return requestJSON<ProtectionStatus>('GET', keys.systemNetwork.protection);
}

/** Enables or disables the kill switch; the response reports whether the operating system really enforces it. */
export function putNetworkProtection(settings: ProtectionSettings): Promise<ProtectionStatus> {
    return requestJSON<ProtectionStatus>('PUT', keys.systemNetwork.protection, settings);
}

/** Read-only view of the packet filter rules: the main ruleset with Yuhaiin's lines marked, and Yuhaiin's rule sets with counters. */
export function getNetworkProtectionRules(): Promise<ProtectionRules> {
    return requestJSON<ProtectionRules>('GET', keys.systemNetwork.protectionRules);
}
