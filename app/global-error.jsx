'use client';
import './globals.css';
import Broken from './error';

export default function Page(props) {
  return <html lang="en"><body><title>Worvane</title><Broken {...props} /></body></html>;
}
