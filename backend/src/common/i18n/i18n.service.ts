import errorsEn from '../../i18n/en/errors.json' with { type: 'json' };
import validationEn from '../../i18n/en/validation.json' with { type: 'json' };
import type { I18nKey } from './keys.generated.js';

type NestedRecord = { [key: string]: string | NestedRecord };

const flatten = (prefix: string, node: NestedRecord, out: Map<string, string>): void => {
  for (const [key, value] of Object.entries(node)) {
    const full = `${prefix}.${key}`;
    if (typeof value === 'string') {
      out.set(full, value);
    } else {
      flatten(full, value, out);
    }
  }
};

/** API-32: Resolves typed i18n keys from JSON catalogues with {arg} interpolation. */
export class I18nService {
  private readonly messages = new Map<string, string>();

  constructor() {
    flatten('errors', errorsEn, this.messages);
    flatten('validation', validationEn, this.messages);
  }

  public t(key: I18nKey, args?: Record<string, string | number>): string {
    return this.translateRaw(key, args);
  }

  public translateRaw(key: string, args?: Record<string, string | number>): string {
    const template = this.messages.get(key) ?? key;
    if (!args) {
      return template;
    }
    return template.replace(/\{(\w+)\}/g, (_match, name: string) => {
      const value = args[name];
      return value === undefined ? `{${name}}` : String(value);
    });
  }
}
