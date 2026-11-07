import { createRootRoute, createRoute, createRouter, Link } from '@tanstack/react-router'
import { Layout } from './components/Layout'
import { Home } from './routes/Home'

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
  component: () => <h1 className="text-3xl font-semibold">Fitts's law</h1>,
})
const hickRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/hick',
  component: () => <h1 className="text-3xl font-semibold">Hick's law</h1>,
})
const gestaltRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/gestalt',
  component: () => <h1 className="text-3xl font-semibold">Gestalt grouping</h1>,
})

const routeTree = rootRoute.addChildren([indexRoute, fittsRoute, hickRoute, gestaltRoute])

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
