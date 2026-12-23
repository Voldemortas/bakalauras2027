import type {RouteMethods} from 'src/routes/types.ts'

export const routes: Record<string, RouteMethods> = {
  '/': {
    GET: {
      component: 'src/routes/landing/Landing.tsx',
    },
  },
  '/example': {
    GET: {
      component: 'src/routes/example/Example.tsx',
      getParams: () => ({minutes: new Date().getMinutes()}),
    },
  },
  '/upload': {
    GET: {
      component: 'src/routes/upload/Upload.tsx',
    },
  },
  '/login': {
    GET: {
      component: 'src/routes/login/Login.tsx',
    },
  },
}
