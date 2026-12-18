import { Redirect } from 'expo-router';

export default function UnknownRouteFallback() {
  return <Redirect href="/" />;
}

