
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
} from 'react-router-dom';

import { HomePage } from './pages/HomePage';
import { PublicLayout } from './components/layout/PublicLayout';
import PropertyMapPage from './features/property-map/PropertyMapPage';
import { PropertiesPage } from './pages/PropertiesPage';

interface PlaceholderPageProps {
  title: string;
}

function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <section className="section">
      <h1>{title}</h1>
      <p>This page is currently under development.</p>
      <Link to="/">Back to Home</Link>
    </section>
  );
}

function NotFoundPage() {
  return (
    <main className="section">
      <h1>404 - Page Not Found</h1>
      <p>The page you're looking for doesn't exist.</p>
      <Link to="/">Return Home</Link>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public layout */}
        <Route element={<PublicLayout />}>
          {/* Homepage */}
          <Route
            path="/"
            element={<HomePage />}
          />

          {/* Property pages */}
          <Route
            path="/properties"
           element={<PropertiesPage />}
          />

          <Route
            path="/properties/:id"
            element={
              <PlaceholderPage title="Property Details" />
            }
          />

          {/* Explore Map */}
          <Route
            path="/explore-map"
            element={<PropertyMapPage />}
          />

          {/* Landlord pages */}
          <Route
            path="/landlord/properties/new"
            element={
              <PlaceholderPage title="List Your Property" />
            }
          />

          {/* Authentication pages */}
          <Route
            path="/login"
            element={<PlaceholderPage title="Log In" />}
          />

          <Route
            path="/register"
            element={<PlaceholderPage title="Sign Up" />}
          />

          {/* Information pages */}
          <Route
            path="/about"
            element={<PlaceholderPage title="About Us" />}
          />

          <Route
            path="/contact"
            element={<PlaceholderPage title="Contact Us" />}
          />

          <Route
            path="/help"
            element={<PlaceholderPage title="Help Center" />}
          />
        </Route>

        {/* Not found */}
        <Route
          path="*"
          element={<NotFoundPage />}
        />
      </Routes>
    </BrowserRouter>
  );
}
