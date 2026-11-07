import { createRootRoute, createRoute, createRouter, Link } from '@tanstack/react-router'
import { Layout } from './components/Layout'
import { Home } from './routes/Home'
import { HowItsBuilt } from './routes/HowItsBuilt'
import { FittsDemo } from './demos/fitts/FittsDemo'
import { HickDemo } from './demos/hick/HickDemo'
import { GestaltDemo } from './demos/gestalt/GestaltDemo'
import { ContrastDemo } from './demos/contrast/ContrastDemo'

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
  component: FittsDemo,
})
const hickRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/hick',
  component: HickDemo,
})
const gestaltRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/gestalt',
  component: GestaltDemo,
})
const contrastRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/contrast',
  component: ContrastDemo,
})

const howItsBuiltRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/how-its-built',
  component: HowItsBuilt,
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  fittsRoute,
  hickRoute,
  gestaltRoute,
  contrastRoute,
  howItsBuiltRoute,
])

export const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL,
  scrollRestoration: true,
})

// Register the router type once: every <Link to>, useNavigate and
// useSearch in the app is now checked against the real route tree.
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
