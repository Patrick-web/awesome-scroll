import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { InAppBrowser } from '@/components/InAppBrowser';

/** In-app browser route: /browser?url=…&title=… */
export default function BrowserScreen() {
  const { url, title } = useLocalSearchParams<{ url: string; title?: string }>();
  if (!url || !/^https?:\/\//i.test(url)) return <Redirect href="/" />;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return <InAppBrowser url={url} title={title} onClose={close} />;
}
