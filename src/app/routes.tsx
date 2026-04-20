import { createBrowserRouter } from 'react-router';
import { AppLayout } from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import ChatLeaveRequest from './pages/ChatLeaveRequest';
import ScheduleCancellation from './pages/ScheduleCancellation';
import LeaveCreation from './pages/LeaveCreation';
import LeaveDetail from './pages/LeaveDetail';
import ReplacementDiscovery from './pages/ReplacementDiscovery';
import AutomatedOutreach from './pages/AutomatedOutreach';
import AcceptanceHandling from './pages/AcceptanceHandling';
import ScheduleUpdate from './pages/ScheduleUpdate';
import FailureHandling from './pages/FailureHandling';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: AppLayout,
    children: [
      { index: true, Component: Dashboard },
      { path: 'chat-leave', Component: ChatLeaveRequest },
      { path: 'schedule-cancellation', Component: ScheduleCancellation },
      { path: 'leave-creation', Component: LeaveCreation },
      { path: 'leave-creation/:id', Component: LeaveDetail },
      { path: 'replacement-discovery', Component: ReplacementDiscovery },
      { path: 'outreach', Component: AutomatedOutreach },
      { path: 'acceptance', Component: AcceptanceHandling },
      { path: 'schedule-update', Component: ScheduleUpdate },
      { path: 'failure-handling', Component: FailureHandling },
    ],
  },
]);
