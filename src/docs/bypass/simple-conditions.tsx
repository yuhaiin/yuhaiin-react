import { ToggleGroup, ToggleItem } from '@/component/v2/togglegroup';
import { GeoIPCountrySelect } from '@/component/geoip-country-select';
import { Button } from '@/component/v2/button';
import { SettingLabel } from '@/component/v2/setting-label';
import { DropdownSelect, SettingSelectVertical, SettingInputVertical } from '@/component/v2/forms';
import { Textarea } from '@/component/v2/input';
import { ProcessPatternHelp, ProcessPatternIssues, routeListPatternIssues } from '@/component/process-patterns';
import { createDefaultRouteList, type RuleDraft, type RuleExpr, type RouteListDetail } from '@/contract/route';
import { Plus, X } from 'lucide-react';
import { createID } from '@/common/id';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { buildSimpleMatcher, type SimpleLeafType, type SimpleMatcher } from './draft';
import type { RuleEditorOptions } from './rule-form';
import { IdentityCondition, identityCondition } from './identity-condition';

const conditionTypes: SimpleLeafType[] = ['host', 'process', 'inbound', 'network', 'port', 'geoip', 'user', 'group', 'credential'];

function listReference(expr: RuleExpr): string {
    return expr.type === 'host' ? expr.host.list : expr.type === 'process' ? expr.process.list : '';
}

function listExpr(type: 'host' | 'process', list: string): RuleExpr {
    return type === 'host' ? { type: 'host', host: { list } } : { type: 'process', process: { list } };
}

function newPrivateList(type: 'host' | 'process', draft: RuleDraft, name: string): RouteListDetail {
    return {
        ...createDefaultRouteList(name),
        id: createID(),
        ownerRuleId: draft.rule.id,
        type,
    };
}

function otherCondition(type: SimpleLeafType): RuleExpr {
    switch (type) {
        case 'user': case 'group': case 'credential': return identityCondition(type, []);
        case 'inbound': return { type, inbound: { names: [] } };
        case 'network': return { type, network: { network: 'tcp' } };
        case 'port': return { type, port: { ports: '' } };
        case 'geoip': return { type, geoip: { countries: '' } };
        default: throw new Error('A list condition requires a list');
    }
}

export type PrivateChoiceHistory = WeakMap<RuleExpr, Partial<Record<'host' | 'process', string>>>;

/** A task-oriented projection of the same rule AST used by the advanced editor. */
export function SimpleConditions({ value, matcher, options, onChange, privateHistory }: {
    value: RuleDraft;
    privateHistory?: PrivateChoiceHistory;
    matcher: SimpleMatcher;
    options: RuleEditorOptions;
    onChange: (draft: RuleDraft) => void;
}) {
    const { t } = useTranslation('routing');
    const { t: uiT } = useTranslation('ui');
    // Keep per-condition private choices when selecting shared data. Object
    // identity follows replacement, so deleting a preceding row cannot mix lists.
    const [localHistory] = useState<PrivateChoiceHistory>(() => new WeakMap());
    const privateChoices = privateHistory ?? localHistory;

    const setMatcher = (next: SimpleMatcher, lists: RouteListDetail[] = value.lists) => {
        onChange({ ...value, lists, rule: { ...value.rule, rules: buildSimpleMatcher(next) } });
    };
    const replaceItem = (index: number, expr: RuleExpr, lists = value.lists) => {
        const previous = matcher.items[index];
        const history = { ...privateChoices.get(previous) };
        const local = value.lists.find(list => list.id === listReference(previous) && list.source.type === 'local');
        if (local && (previous.type === 'host' || previous.type === 'process')) history[previous.type] = local.id;
        privateChoices.set(expr, history);
        setMatcher({ ...matcher, items: matcher.items.map((item, i) => i === index ? expr : item) }, lists);
    };
    const newListCondition = (index: number, type: 'host' | 'process') => {
        const remembered = privateChoices.get(matcher.items[index])?.[type];
        const existing = value.lists.find(list => list.id === remembered && list.type === type && list.source.type === 'local');
        const list = existing ?? newPrivateList(type, value, t('privateList'));
        replaceItem(index, listExpr(type, list.id), existing ? value.lists : [...value.lists, list]);
    };
    const chooseType = (index: number, type: SimpleLeafType) => {
        if (type === 'host' || type === 'process') newListCondition(index, type);
        else replaceItem(index, otherCondition(type));
    };
    const addCondition = () => {
        const list = newPrivateList('host', value, t('privateList'));
        setMatcher({ join: matcher.join === 'always' ? 'any' : matcher.join, items: [...matcher.items, listExpr('host', list.id)] }, [...value.lists, list]);
    };
    const updateList = (id: string, patch: (list: RouteListDetail) => RouteListDetail) => {
        onChange({ ...value, lists: value.lists.map(list => list.id === id ? patch(list) : list) });
    };
    const setShared = (id: string, checked: boolean) => {
        const share = value.shareLists ?? [];
        onChange({ ...value, shareLists: checked ? [...new Set([...share, id])] : share.filter(item => item !== id) });
    };

    return <section className="space-y-4 border-t border-ui-border/60 pt-5">
        <h3 className="text-base font-semibold text-ui-heading">{t('matchTraffic')}</h3>
        <ToggleGroup type="single" value={matcher.join === 'always' ? 'always' : 'any'} aria-label={t('matchScope')} className="grid grid-cols-2"
            onValueChange={mode => { if (mode === 'always') setMatcher({ join: 'always', items: [] }); else if (mode === 'any' && matcher.join === 'always') addCondition(); }}>
            <ToggleItem value="any">{t('matchSelectedTraffic')}</ToggleItem><ToggleItem value="always">{t('condition.always')}</ToggleItem>
        </ToggleGroup>
        {matcher.join === 'always' ? <p className="rounded-ui-md border border-ui-warning/30 bg-ui-warning-soft/40 p-3 text-sm text-ui-muted">{t('allTrafficHelp')}</p> : <>
            {matcher.items.length > 1 && <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-ui-muted">{t('combineConditions')}</span>
                <ToggleGroup type="single" value={matcher.join} aria-label={t('combineConditions')} onValueChange={join => { if (join === 'any' || join === 'all') setMatcher({ ...matcher, join }); }}>
                    {(['any', 'all'] as const).map(join => <ToggleItem key={join} value={join}>{t(join === 'all' ? 'matchEveryCondition' : 'matchAnyCondition')}</ToggleItem>)}
                </ToggleGroup>
            </div>}
            <div className="space-y-3">
                {matcher.items.map((expr, index) => {
                    const listId = listReference(expr);
                    const local = value.lists.find(list => list.id === listId && list.source.type === 'local');
                    const isList = expr.type === 'host' || expr.type === 'process';
                    const listType = expr.type === 'process' ? 'process' : 'host';
                    const listChoices = options.lists.filter(id => listType === 'process'
                        ? options.listTypes?.[id] === 'process'
                        : ['host', 'hosts_as_host'].includes(options.listTypes?.[id] ?? 'host'));
                    if (listId && !local && !listChoices.includes(listId)) listChoices.unshift(listId);
                    return <div key={index} className="flex min-w-0 flex-col gap-3 rounded-ui-lg border border-ui-border/70 bg-ui-surface-muted/20 p-3 sm:p-4">
                        <div className="flex min-w-0 items-start gap-2">
                            <span className="mt-2 shrink-0 font-mono text-xs text-ui-muted">#{index + 1}</span>
                            <div className="min-w-0 flex-1">
                                <SettingSelectVertical className="mb-0" label={t('conditionOperator')} value={expr.type}
                                    values={conditionTypes.map(type => [t('condition.' + type), type] as [string, string])}
                                    onChange={type => chooseType(index, type as SimpleLeafType)} />
                            </div>
                            <Button type="button" size="icon" variant="outline-secondary" className="mt-6 h-8 w-8 border-transparent"
                                disabled={matcher.items.length === 1} aria-label={t('removeCondition')}
                                title={t('removeCondition')}
                                onClick={() => setMatcher({ ...matcher, items: matcher.items.filter((_, i) => i !== index) })}>
                                <X size={16}/>
                            </Button>
                        </div>
                        {isList && <>
                            <SettingSelectVertical className="mb-0" label={t('matchingSource')} value={local ? 'private' : 'shared'}
                                values={[[t('enterMatchingData'), 'private'], [t('chooseSharedList'), 'shared']]}
                                onChange={source => source === 'private'
                                    ? newListCondition(index, listType)
                                    : replaceItem(index, listExpr(listType, ''))} />
                            {local ? <>
                                <label className="block space-y-2">
                                    <SettingLabel>{t('onePerLine')}</SettingLabel>
                                    <Textarea code className="min-h-28 w-full bg-ui-surface"
                                        value={local.source.local?.lists?.join('\n') ?? ''}
                                        onChange={event => updateList(local.id, list => ({
                                            ...list, source: { type: 'local', local: { lists: event.target.value.split('\n') } },
                                        }))}
                                        placeholder={expr.type === 'host' ? 'example.com\n*.example.com\n10.0.0.0/8' : '/usr/bin/firefox\n/Applications/Firefox.app/**'} />
                                </label>
                                {expr.type === 'process' && <><ProcessPatternIssues issues={routeListPatternIssues(local)} /><ProcessPatternHelp /></>}
                                <label className="flex items-center gap-2 text-sm text-ui-muted">
                                    <input type="checkbox" checked={value.shareLists?.includes(local.id) ?? false}
                                        onChange={event => setShared(local.id, event.target.checked)} />
                                    {t('shareMatchingData')}
                                </label>
                                {value.shareLists?.includes(local.id) && <>
                                    <SettingInputVertical className="mb-0" label={t('matchingData')} value={local.name}
                                        onChange={name => updateList(local.id, list => ({ ...list, name }))} />
                                    <p className="text-xs text-ui-muted">{t('shareMatchingHelp')}</p>
                                </>}
                            </> : <>
                                <SettingSelectVertical className="mb-0" label={t('sharedList')} value={listId}
                                    emptyChoose emptyChooseName={t('chooseSharedList')}
                                    values={listChoices.map(id => [options.listNames?.[id] ?? id, id] as [string, string])}
                                    onChange={id => replaceItem(index, listExpr(listType, id))} />
                                {!listId && <p role="status" className="text-xs text-ui-warning">{t('selectMatchingData')}</p>}
                            </>}
                        </>}
                        {expr.type === 'user' && <IdentityCondition kind="user" ids={expr.user.ids} onChange={ids => replaceItem(index, identityCondition('user', ids))} />}
                        {expr.type === 'group' && <IdentityCondition kind="group" ids={expr.group.ids} onChange={ids => replaceItem(index, identityCondition('group', ids))} />}
                        {expr.type === 'credential' && <IdentityCondition kind="credential" ids={expr.credential.ids} onChange={ids => replaceItem(index, identityCondition('credential', ids))} />}
                        {expr.type === 'network' && <SettingSelectVertical className="mb-0" label={uiT('network')}
                            value={expr.network.network} values={[[uiT('tcp'), 'tcp'], [uiT('udp'), 'udp']]}
                            onChange={network => replaceItem(index, { type: 'network', network: { network } })} />}
                        {expr.type === 'port' && <SettingInputVertical className="mb-0" label={uiT('port')}
                            value={expr.port.ports} placeholder="80,443,1000-2000"
                            onChange={ports => replaceItem(index, { type: 'port', port: { ports } })} />}
                        {expr.type === 'geoip' && <GeoIPCountrySelect value={expr.geoip.countries}
                            onChange={countries => replaceItem(index, { type: 'geoip', geoip: { countries } })} />}
                        {expr.type === 'inbound' && <div className="space-y-2">
                            <SettingLabel>{t('condition.inbound')}</SettingLabel>
                            <DropdownSelect
                                values={expr.inbound.names ?? (expr.inbound.name ? [expr.inbound.name] : [])}
                                items={[...new Set([...options.inbounds, ...(expr.inbound.names ?? [])])]}
                                format={id => options.inboundNames?.[id] ?? id}
                                onUpdate={names => replaceItem(index, { type: 'inbound', inbound: { names } })} />
                        </div>}
                    </div>;
                })}
            </div>
            <Button type="button" size="sm" variant="outline-secondary" className="gap-2" onClick={addCondition}>
                <Plus size={15}/>{t('addCondition')}
            </Button>
        </>}
    </section>;
}
