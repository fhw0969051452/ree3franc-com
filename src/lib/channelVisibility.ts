// Keep the channel identity visible, without offering its unavailable publications.
const UNAVAILABLE_CHANNEL = 'e0086776-087c-4359-8cc4-26aded68839e';

export function isVisibleChannelPublication(item: { channel_id: string | null }): boolean {
  return item.channel_id !== UNAVAILABLE_CHANNEL;
}