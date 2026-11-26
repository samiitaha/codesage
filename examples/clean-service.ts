// Example file demonstrating well-architected, typed TypeScript for CodeSage

export interface UserSession {
  readonly id: string;
  readonly role: 'admin' | 'member' | 'guest';
  readonly expiresAt: Date;
}

export class SessionManager {
  private readonly sessions = new Map<string, UserSession>();

  public createSession(userId: string, role: UserSession['role'], ttlSeconds = 3600): UserSession {
    const session: UserSession = {
      id: crypto.randomUUID(),
      role,
      expiresAt: new Date(Date.now() + ttlSeconds * 1000)
    };
    this.sessions.set(session.id, session);
    return session;
  }

  public getValidSession(sessionId: string): UserSession | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;
    if (Date.now() > session.expiresAt.getTime()) {
      this.sessions.delete(sessionId);
      return null;
    }
    return session;
  }
}
