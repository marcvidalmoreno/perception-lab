import { createRootRoute, createRoute, createRouter, lazyRouteComponent, Link } from '@tanstack/react-router'
import { Layout } from './components/Layout'
import { Home } from './routes/Home'

/*
 * Each demo is its own chunk: lazyRouteComponent wraps a dynamic import(),
 * so a demo's code is downloaded the first time you open it (or hover or
 * focus a link to it, with defaultPreload: 'intent' below), not on page load.
 */

const rootRoute = createRootRoute({
  component: Layout,
  notFoundComponent: () => (
    <div>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-4">
        <Link to="/">Back to all demos</Link>
      </p>
    </div>
  ),
})

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: Home })
const fittsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/fitts',
  component: lazyRouteComponent(() => import('./demos/fitts/FittsDemo'), 'FittsDemo'),
})
const steeringRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/steering',
  component: lazyRouteComponent(() => import('./demos/steering/SteeringDemo'), 'SteeringDemo'),
})
const reactionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reaction-time',
  component: lazyRouteComponent(() => import('./demos/reaction/ReactionDemo'), 'ReactionDemo'),
})
const hickRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/hick',
  component: lazyRouteComponent(() => import('./demos/hick/HickDemo'), 'HickDemo'),
})
const latencyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/latency',
  component: lazyRouteComponent(() => import('./demos/latency/LatencyDemo'), 'LatencyDemo'),
})
const searchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/visual-search',
  component: lazyRouteComponent(() => import('./demos/search/SearchDemo'), 'SearchDemo'),
})
const stroopRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/stroop',
  component: lazyRouteComponent(() => import('./demos/stroop/StroopDemo'), 'StroopDemo'),
})
const changeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/change-blindness',
  component: lazyRouteComponent(() => import('./demos/change/ChangeDemo'), 'ChangeDemo'),
})
const memoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/memory-span',
  component: lazyRouteComponent(() => import('./demos/memory/MemoryDemo'), 'MemoryDemo'),
})
const gestaltRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/gestalt',
  component: lazyRouteComponent(() => import('./demos/gestalt/GestaltDemo'), 'GestaltDemo'),
})
const contrastRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/contrast',
  component: lazyRouteComponent(() => import('./demos/contrast/ContrastDemo'), 'ContrastDemo'),
})

const weberRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/weber',
  component: lazyRouteComponent(() => import('./demos/weber/WeberDemo'), 'WeberDemo'),
})
const opticalRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/optical-alignment',
  component: lazyRouteComponent(() => import('./demos/optical/OpticalDemo'), 'OpticalDemo'),
})

const howItsBuiltRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/how-its-built',
  component: lazyRouteComponent(() => import('./routes/HowItsBuilt'), 'HowItsBuilt'),
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  fittsRoute,
  steeringRoute,
  reactionRoute,
  hickRoute,
  latencyRoute,
  searchRoute,
  stroopRoute,
  changeRoute,
  memoryRoute,
  gestaltRoute,
  contrastRoute,
  weberRoute,
  opticalRoute,
  howItsBuiltRoute,
])

export const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL,
  scrollRestoration: true,
  defaultPreload: 'intent',
})

// Register the router type once: every <Link to>, useNavigate and
// useSearch in the app is now checked against the real route tree.
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
