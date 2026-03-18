// Type declaration for optional @whiskeysockets/baileys module
// This module is only required when WHATSAPP_PROVIDER=baileys
// The actual package is loaded dynamically at runtime
declare module '@whiskeysockets/baileys' {
  export default function makeWASocket(opts: any): any;
  export const DisconnectReason: any;
  export function useMultiFileAuthState(path: string): Promise<{ state: any; saveCreds: () => Promise<void> }>;
}
