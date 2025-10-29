import {
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import ListRoute from "./routes/ListRoute";
import DetailRoute from "./routes/DetailRoute";

// Root route component
const rootRoute = createRootRoute({
  component: () => (
    <div className="app">
      <Outlet />
    </div>
  ),
});

// Import Outlet from react-router for nested routes
import { Outlet } from "@tanstack/react-router";

// List route
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: ListRoute,
});

// Detail route with ID parameter
const detailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/prescription/$id",
  component: DetailRoute,
});

// Create the route tree
const routeTree = rootRoute.addChildren([indexRoute, detailRoute]);

// Create and export the router
export const router = createRouter({ routeTree });
