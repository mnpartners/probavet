import { getRequestConfig } from 'next-intl/server';
import { cookies, headers } from 'next/headers';

export default getRequestConfig(async () => {
  const cookieStore = cookies();
  let locale = cookieStore.get('locale')?.value;

  if (!locale) {
    const acceptLanguage = headers().get('accept-language') || '';
    if (acceptLanguage.includes('vi')) {
      locale = 'vi';
    } else if (acceptLanguage.includes('zh')) {
      locale = 'zh';
    } else {
      locale = 'en';
    }
  }

  const supportedLocales = ['en', 'vi', 'zh'];
  if (!supportedLocales.includes(locale)) {
    locale = 'en';
  }

  const messages = await import(`./${locale}.json`);

  return {
    locale,
    messages: messages.default,
  };
});
