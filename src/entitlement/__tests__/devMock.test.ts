import { createDevMockProvider } from '../providers/devMock';

describe('createDevMockProvider', () => {
  it('is not owned before any purchase', async () => {
    const provider = createDevMockProvider('com.legendario.hardline.lifetime');
    await provider.init(() => {});
    expect(await provider.isOwned()).toBe(false);
    expect(await provider.restore()).toBe(false);
  });

  it('purchase resolves purchased, fires onOwned and persists ownership', async () => {
    const provider = createDevMockProvider('com.legendario.hardline.lifetime');
    let ownedEvents = 0;
    await provider.init(() => {
      ownedEvents += 1;
    });

    await expect(provider.purchase()).resolves.toEqual({ kind: 'purchased' });

    expect(ownedEvents).toBe(1);
    expect(await provider.isOwned()).toBe(true);
    expect(await provider.restore()).toBe(true);
    // restore fires onOwned again so a fresh install re-unlocks.
    expect(ownedEvents).toBe(2);
  });

  it('exposes the configured product with a display price', async () => {
    const provider = createDevMockProvider('com.legendario.hardline.lifetime');
    await provider.init(() => {});
    const product = await provider.getProduct();
    expect(product).not.toBeNull();
    expect(product?.id).toBe('com.legendario.hardline.lifetime');
    expect(product?.displayPrice).toMatch(/\$\d+\.\d{2}/);
  });
});
