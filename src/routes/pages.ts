import {baseEditParams} from 'src/routes/base/baseEditParams.ts'
import {getBaseListParams} from 'src/routes/base/getBaseListParams.ts'
import {handleBaseDelete} from 'src/routes/base/deleteBase.ts'
import {handleBasePost} from 'src/routes/base/saveBase.ts'
import {handleBasePut} from 'src/routes/base/updateBase.ts'
import {defineRoutes} from 'src/routes/common/defineRoutes.ts'
import {collectPages} from 'src/routes/common/pageConfig.ts'
import {hasRole, isLoggedIn} from 'src/routes/common/pageHelpers.ts'
import {renderReact} from 'src/routes/common/renderReact.tsx'
import {handleLoginPost} from 'src/routes/login/login.ts'
import {handleLogout} from 'src/routes/login/logout.ts'

export const routes = defineRoutes({
  '/': renderReact('src/routes/landing/Landing.tsx'),
  '/example': renderReact('src/routes/example/Example.tsx', {
    params: () => ({minutes: new Date().getMinutes()}),
  }),
  '/upload': renderReact('src/routes/upload/Upload.tsx', {
    guard: isLoggedIn,
    css: ['/common/zoom.css', '/upload/upload.css'],
  }),
  '/base': {
    GET: renderReact('src/routes/base/BaseList.tsx', {
      guard: hasRole('admin'),
      params: getBaseListParams,
      css: ['/base/base.css'],
    }),
  },
  '/base/new': {
    GET: renderReact('src/routes/base/BaseNew.tsx', {
      guard: hasRole('admin'),
      css: ['/common/zoom.css', '/base/base.css'],
    }),
    POST: handleBasePost,
  },
  '/base/:id/edit': {
    GET: renderReact('src/routes/base/BaseEdit.tsx', {
      guard: hasRole('admin'),
      params: baseEditParams,
      css: ['/common/zoom.css', '/base/base.css'],
    }),
  },
  '/base/:id': {
    GET: renderReact('src/routes/base/BasePreview.tsx', {
      guard: hasRole('admin'),
      params: baseEditParams,
      css: ['/common/zoom.css', '/base/base.css'],
    }),
    PUT: handleBasePut,
    DELETE: handleBaseDelete,
  },
  '/login': {
    GET: renderReact('src/routes/login/Login.tsx', {
      css: ['/login/login.css'],
    }),
    POST: handleLoginPost,
  },
  '/logout': {
    GET: handleLogout,
    POST: handleLogout,
  },
})

export const pageEntries = collectPages(routes)
