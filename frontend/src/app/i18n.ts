import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

import auth from '../locales/en/auth.json';
import board from '../locales/en/board.json';
import common from '../locales/en/common.json';
import errors from '../locales/en/errors.json';
import overview from '../locales/en/overview.json';
import products from '../locales/en/products.json';
import team from '../locales/en/team.json';
import validation from '../locales/en/validation.json';

export const resources = {
  en: {
    common,
    errors,
    validation,
    auth,
    overview,
    products,
    board,
    team,
  },
} as const;

void i18next.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  defaultNS: 'common',
  resources,
  interpolation: {
    escapeValue: false,
  },
});

export { i18next };
