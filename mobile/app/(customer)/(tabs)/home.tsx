// Home was merged into Explore. This file is no longer needed: delete it.
import { Redirect } from 'expo-router';

export default function Home() {
  return <Redirect href="/explore" />;
}
