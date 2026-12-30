const KEY = "ssj_pin";
/** Browser storage can be switched off, so failures are ignored. */
export const readPin = () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } };
export const savePin = (pin: string) => { try { localStorage.setItem(KEY, pin); } catch { /* not remembered */ } };
