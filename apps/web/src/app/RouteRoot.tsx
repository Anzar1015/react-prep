import { Outlet, ScrollRestoration } from 'react-router';

export function RouteRoot() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
