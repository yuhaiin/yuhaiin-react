import { expect, it } from 'vitest';
import { keys, under } from './keys';

it('invalidates every resolver view, including the paged directory', () => {
    const resolvers = under('/api/v2/resolvers');
    for (const key of [keys.resolvers.options, keys.resolvers.list({ page: 2, pageSize: 20, query: '' }), keys.resolvers.detail('dns')]) expect(resolvers(key as never)).toBe(true);
    expect(resolvers(keys.resolver.cache)).toBe(false);
    expect(resolvers(undefined)).toBe(false);
});

it('keeps a record apart from the collection keys, whatever its id is', () => {
    expect(keys.resolvers.detail('options')).not.toEqual(keys.resolvers.options);
    expect(keys.inbounds.detail('config')).not.toEqual(keys.inbounds.config);
});
