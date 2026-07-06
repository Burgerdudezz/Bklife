export type GoogleOAuthStatus = {
  connected: boolean
  accountEmail: string | null
  expiresAt: string | null
}

export const googleOAuthService = {
  async connect(): Promise<GoogleOAuthStatus> {
    return {
      connected: false,
      accountEmail: null,
      expiresAt: null
    }
  },
  async disconnect(): Promise<void> {
    return
  }
}
