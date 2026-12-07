import { createBrowserRouter } from 'react-router';

export const router = createBrowserRouter([
  {
    path: '/',
    children: [
      {
        index: true,
        lazy: async () => {
          const { default: Home } = await import('@/pages/Home/Home');
          return { Component: Home };
        },
      },
      {
        lazy: async () => {
          const { default: MainLayout } = await import('@/layouts/MainLayout');
          return { Component: MainLayout };
        },
        children: [
          {
            path: 'ai-planner',
            lazy: async () => {
              const { default: AiPlanner } = await import('@/pages/Trips/AiPlanner');
              return { Component: AiPlanner };
            },
          },
          {
            path: 'trips',
            children: [
              {
                index: true,
                lazy: async () => {
                  const { default: MyTrips } = await import('@/pages/Trips/MyTrips');
                  return { Component: MyTrips };
                },
              },
              {
                path: 'new',
                lazy: async () => {
                  const { default: TripPlanForm } = await import('@/pages/Trips/TripPlanForm');
                  return { Component: TripPlanForm };
                },
              },
              {
                path: ':planId/edit',
                lazy: async () => {
                  const { default: TripPlanForm } = await import('@/pages/Trips/TripPlanForm');
                  return { Component: TripPlanForm };
                },
              },
              {
                path: ':planId',
                lazy: async () => {
                  const { default: TripDetails } = await import('@/pages/Trips/TripDetails');
                  return { Component: TripDetails };
                },
              },
            ]
          },
          {
            path: 'map',
            lazy: async () => {
              const { default: MapPage } = await import('@/pages/Map/MapPage');
              return { Component: MapPage };
            },
          },
          {
            path: 'shared',
            lazy: async () => {
              const { default: SectionPage } = await import('@/pages/Sections/SectionPage');
              return { Component: SectionPage };
            },
          },
          {
            path: '*',
            lazy: async () => {
              const { default: SectionPage } = await import('@/pages/Sections/SectionPage');
              return { Component: SectionPage };
            },
          },
        ],
      },
    ],
  },
]);
