import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { HubPage } from './hub/HubPage';
import { NotFoundPage } from './hub/NotFoundPage';
import { hubCopy } from './hub/copy';
import { RouteFallback } from './shared/ui';

/*
 * Code splitting (Phase 6). The hub stays in the main bundle; each app loads on its first
 * visit from one module, so /pro and /app are one bundle each. Insights (with Recharts) and
 * the styleguide get bundles of their own. Imports are cached, so later routes load instantly.
 */
const pro = () => import('./apps/pro/proRoutes');
const app = () => import('./apps/patient/patientRoutes');

/** A route `lazy` loader that takes one named component from a module. */
function from<M>(load: () => Promise<M>, name: keyof M) {
  return async () => ({ Component: (await load())[name] as ComponentType });
}

const fallback = <RouteFallback label={hubCopy.loading} />;

export const router = createBrowserRouter([
  { path: '/', element: <HubPage /> },
  {
    path: '/styleguide',
    lazy: from(() => import('./styleguide/StyleguidePage'), 'StyleguidePage'),
    hydrateFallbackElement: fallback,
  },
  {
    path: '/pro',
    lazy: from(pro, 'ProLayout'),
    hydrateFallbackElement: fallback,
    children: [
      { index: true, element: <Navigate to="today" replace /> },
      { path: 'today', lazy: from(pro, 'TodayPage') },
      { path: 'agenda', lazy: from(pro, 'AgendaPage') },
      { path: 'patients', lazy: from(pro, 'PatientsPage') },
      { path: 'patients/:id', lazy: from(pro, 'PatientFilePage') },
      { path: 'messages', lazy: from(pro, 'MessagesPage') },
      { path: 'messages/new', lazy: from(pro, 'ComposeMessagesPage') },
      { path: 'messages/:threadId', lazy: from(pro, 'MessagesPage') },
      { path: 'teleconsultation', lazy: from(pro, 'TeleconsultationPage') },
      { path: 'teleconsultation/:appointmentId', lazy: from(pro, 'ConsultationRoomPage') },
      { path: 'billing', lazy: from(pro, 'BillingPage') },
      {
        path: 'insights',
        lazy: from(() => import('./apps/pro/pages/InsightsPage'), 'InsightsPage'),
      },
      {
        path: 'settings',
        lazy: from(pro, 'SettingsLayout'),
        children: [
          { index: true, element: <Navigate to="booking" replace /> },
          { path: 'booking', lazy: from(pro, 'BookingSection') },
          { path: 'visit-types', lazy: from(pro, 'VisitTypesSection') },
          { path: 'hours', lazy: from(pro, 'HoursSection') },
          { path: 'reminders', lazy: from(pro, 'RemindersSection') },
          { path: 'team', lazy: from(pro, 'TeamSection') },
          { path: 'profile', lazy: from(pro, 'ProfileSection') },
          { path: '*', element: <Navigate to="/pro/settings/booking" replace /> },
        ],
      },
      { path: '*', lazy: from(pro, 'ProNotFoundPage') },
    ],
  },
  {
    path: '/app',
    lazy: from(app, 'PatientLayout'),
    hydrateFallbackElement: fallback,
    children: [
      { index: true, element: <Navigate to="home" replace /> },
      { path: 'welcome', lazy: from(app, 'WelcomePage') },
      { path: 'welcome/sign-in', lazy: from(app, 'SignInPage') },
      // Every signed-in screen sits above the one tab bar in PatientLayout (SDD §8.1).
      { path: 'home', lazy: from(app, 'HomePage') },
      { path: 'appointments', lazy: from(app, 'AppointmentsPage') },
      { path: 'messages', lazy: from(app, 'MessagesPage') },
      { path: 'documents', lazy: from(app, 'DocumentsPage') },
      { path: 'account', lazy: from(app, 'AccountPage') },
      { path: 'appointments/:id', lazy: from(app, 'AppointmentDetailPage') },
      { path: 'appointments/:id/reschedule', lazy: from(app, 'ReschedulePage') },
      { path: 'appointments/:id/video', lazy: from(app, 'VideoVisitPage') },
      { path: 'messages/new', lazy: from(app, 'NewMessagePage') },
      { path: 'messages/:threadId', lazy: from(app, 'ThreadPage') },
      { path: 'documents/upload', lazy: from(app, 'UploadDocumentPage') },
      { path: 'documents/:id', lazy: from(app, 'DocumentViewerPage') },
      { path: 'account/profile', lazy: from(app, 'ProfilePage') },
      { path: 'account/relatives', lazy: from(app, 'RelativesPage') },
      { path: 'account/notifications', lazy: from(app, 'NotificationsPage') },
      { path: 'account/privacy', lazy: from(app, 'PrivacyPage') },
      { path: 'account/help', lazy: from(app, 'HelpPage') },
      { path: 'account/demo', lazy: from(app, 'DemoToolsPage') },
      { path: 'search', lazy: from(app, 'SearchPage') },
      { path: 'practitioners/:id', lazy: from(app, 'PractitionerPage') },
      {
        path: 'book/:practitionerId',
        // The index resumes a booking at its last step (BookingLayout).
        lazy: from(app, 'BookingLayout'),
        children: [
          { index: true, element: null },
          { path: 'who', lazy: from(app, 'WhoStep') },
          { path: 'history', lazy: from(app, 'HistoryStep') },
          { path: 'visit-type', lazy: from(app, 'VisitTypeStep') },
          { path: 'slot', lazy: from(app, 'SlotStep') },
          { path: 'review', lazy: from(app, 'ReviewStep') },
          { path: 'done', lazy: from(app, 'ConfirmationStep') },
        ],
      },
      { path: '*', element: <Navigate to="home" replace /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
