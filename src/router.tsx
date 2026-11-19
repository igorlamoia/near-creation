import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import RouteLayout from './pages/RouteLayout'
import Dashboard from './pages/Dashboard'
import Materials from './pages/Materials'
import Pricing from './pages/Pricing'
import Products from './pages/Products'
import Settings from './pages/Settings'
import Simulator from './pages/Simulator'
import Finance from './pages/Finance'
import Purchases from './pages/Purchases'

const rootRoute = createRootRoute({ component: RouteLayout })

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: Dashboard,
})
const dashboardAliasRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/dashboard',
  component: Dashboard,
})
const materialsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/materials',
  component: Materials,
})
const financeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/finance',
  component: Finance,
})
const purchasesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/purchases',
  component: Purchases,
})
const pricingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/pricing',
  component: Pricing,
})
const productsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/products',
  component: Products,
})
const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  component: Settings,
})
const simulatorRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/simulator',
  component: Simulator,
})
const legacySimulatorRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/simulador',
  component: Simulator,
})

const routeTree = rootRoute.addChildren([
  dashboardRoute,
  dashboardAliasRoute,
  financeRoute,
  purchasesRoute,
  materialsRoute,
  pricingRoute,
  productsRoute,
  settingsRoute,
  simulatorRoute,
  legacySimulatorRoute,
])

export const router = createRouter({
  routeTree,
  basepath: '/near-creation',
  defaultPreload: 'intent',
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
