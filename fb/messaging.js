export async function isSupported() { return false; }
export function getMessaging() { return {}; }
export async function getToken() { throw new Error('demo'); }
export function onMessage() { return () => {}; }
export async function deleteToken() { return true; }
