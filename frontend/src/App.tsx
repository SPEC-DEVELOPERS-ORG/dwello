import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PublicLayout } from './components/layout/PublicLayout';
import PropertyMapPage from './features/property-map/PropertyMapPage';
import { HERO_PHOTO, photo } from './lib/photo';
import { HomePage } from './pages/HomePage';
import { NoticePage } from './pages/NoticePage';
import { PropertiesPage } from './pages/PropertiesPage';
import { PropertyDetailsPage } from './pages/PropertyDetailsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/properties" element={<PropertiesPage />} />
          <Route path="/properties/:id" element={<PropertyDetailsPage />} />
          <Route path="/explore-map" element={<PropertyMapPage />} />

          {/* Pages still being built */}
          <Route
            path="/landlord/properties/new"
            element={
              <NoticePage title="Listing opens soon">
                <p>Owners will add photos, a price and the details of their home here. This page is still being built.</p>
              </NoticePage>
            }
          />
          <Route
            path="/login"
            element={
              <NoticePage title="Log in opens soon">
                <p>This page is still being built. You can look through every home without an account.</p>
              </NoticePage>
            }
          />
          <Route
            path="/register"
            element={
              <NoticePage title="Sign up opens soon">
                <p>This page is still being built. You can look through every home without an account.</p>
              </NoticePage>
            }
          />
          <Route
            path="/about"
            element={
              <NoticePage title="A clearer way to rent in Jimma" image={photo(HERO_PHOTO, 1600)}>
                <p>Dwello brings homes for rent together in one place, with photos, a monthly price and three checks: the owner’s identity, the ownership, and the listing’s details.</p>
                <p>We’re starting with Jimma.</p>
              </NoticePage>
            }
          />
          <Route
            path="/contact"
            element={
              <NoticePage title="Contact details are on the way">
                <p>This page is still being built.</p>
              </NoticePage>
            }
          />
          <Route
            path="/help"
            element={
              <NoticePage title="Help center opens soon">
                <p>This page is still being built.</p>
              </NoticePage>
            }
          />

          <Route
            path="*"
            element={
              <NoticePage title="There’s no page at this address">
                <p>Check the link, or start again from the homes.</p>
              </NoticePage>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
