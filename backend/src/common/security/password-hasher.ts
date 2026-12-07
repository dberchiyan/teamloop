import argon2 from 'argon2';

// AUTH-4: Pre-computed argon2id hash used for constant-time dummy verification on unknown emails.
const DUMMY_PASSWORD = 'teamloop-dummy-password-for-constant-timing';

/** AUTH-4: argon2id password hashing and constant-time verification. */
export class PasswordHasher {
  private dummyHashPromise: Promise<string> | undefined;

  public async hash(password: string): Promise<string> {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  public async verify(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }

  public async dummyVerify(password: string): Promise<void> {
    this.dummyHashPromise ??= this.hash(DUMMY_PASSWORD);
    const dummyHash = await this.dummyHashPromise;
    await this.verify(dummyHash, password);
  }
}
