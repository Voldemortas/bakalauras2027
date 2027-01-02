import {createUser} from 'src/routes/admin/createUser.ts'
import {deleteUser} from 'src/routes/admin/deleteUser.ts'
import {getAdminParams} from 'src/routes/admin/getAdminParams.ts'
import {getBaseParams} from 'src/routes/base/getBaseParams.ts'
import {getBaseListParams} from 'src/routes/base/getBaseListParams.ts'
import {handleBaseDelete} from 'src/routes/base/deleteBase.ts'
import {handleBaseDefaultPut} from 'src/routes/base/setDefaultBase.ts'
import {handleBasePost} from 'src/routes/base/saveBase.ts'
import {handleBasePut} from 'src/routes/base/updateBase.ts'
import {clientBundle} from 'src/routes/common/clientBundle.ts'
import {defineRoutes} from 'src/routes/common/defineRoutes.ts'
import {collectPages} from 'src/routes/common/pageConfig.ts'
import {hasRole, isLoggedIn} from 'src/routes/common/pageHelpers.ts'
import {renderReact} from 'src/routes/common/renderReact.tsx'
import {stylesheetRoutes} from 'src/routes/common/stylesheets.ts'
import {
  getGroupParams,
  getRegionParams,
  handleGroupData,
  handleRegionData,
  handleRegionsData,
} from 'src/routes/group/getGroupParams.ts'
import {
  handleGroupSvg,
  handleRegionSvg,
} from 'src/routes/group/groupArtifacts.tsx'
import {
  getCombosPageParams,
  getSimilarityPageParams,
  type GroupPageRecord,
} from 'src/routes/group/getGroupPageParams.ts'
import {groupTitle} from 'src/routes/group/groupTitle.ts'
import {
  getLandingParams,
  getMapLandingParams,
} from 'src/routes/landing/getLandingParams.ts'
import {handleLoginPost} from 'src/routes/login/login.ts'
import {handleLogout} from 'src/routes/login/logout.ts'
import {handleMapDelete} from 'src/routes/map/deleteMap.ts'
import {handleGeneratedSvg} from 'src/routes/map/mapArtifacts.tsx'
import {getMapEditPageParams} from 'src/routes/map/getMapEditParams.ts'
import {plainText} from 'src/routes/map/markup.tsx'
import {getMapListParams} from 'src/routes/map/getMapListParams.ts'
import {
  getMapCopyParams,
  getMapNewParams,
} from 'src/routes/map/getMapNewParams.ts'
import {handleMapPost} from 'src/routes/map/saveMap.ts'
import {
  getMapViewParams,
  handleMapData,
} from 'src/routes/map/getMapViewParams.ts'
import {handleMapPut} from 'src/routes/map/updateMap.ts'
import {handleMapDefaultPut} from 'src/routes/map/setDefaultMap.ts'
import {getUserParams} from 'src/routes/user/getUserParams.ts'
import {handleInfoPut} from 'src/routes/user/updateInfo.ts'
import {handlePasswordPut} from 'src/routes/user/updatePassword.ts'
import type {Routes} from 'src/routes/types.ts'

const mapTitle = ({map}: {map: {name: string}}) => plainText(map.name)
const mapsTitle = ({maps}: {maps: {name: string}[]}) => groupTitle(maps)
const linkedTitle = ({maps, selectedIds}: GroupPageRecord) =>
  groupTitle(selectedIds!.map((id) => maps.find((map) => map.id === id)!)) ||
  'Persidengimai'
const landingTitle = ({
  maps,
  mapId,
}: {
  maps: {id: string; name: string}[]
  mapId: string
}) => plainText(maps.find(({id}) => id === mapId)!.name)
const baseTitle = ({base}: {base: {name: string}}) => base.name

const ZOOM_CSS = 'src/routes/common/zoom.css'
const BASE_CSS = 'src/routes/base/base.css'
const LIST_CSS = 'src/routes/common/list.css'
const MAP_CSS = 'src/routes/map/map.css'
const MAP_VIEWER_CSS = 'src/routes/map/mapViewer.css'
const LANDING_CSS = 'src/routes/landing/landing.css'
const GROUP_CSS = 'src/routes/group/group.css'

const LANDING_STYLES = [ZOOM_CSS, MAP_CSS, MAP_VIEWER_CSS, LANDING_CSS]
const GROUPS_STYLES = [...LANDING_STYLES, GROUP_CSS]

function groupsPage(params: (req: Request) => GroupPageRecord | null) {
  return renderReact('src/routes/group/Groups.tsx', {
    title: linkedTitle,
    params,
    css: GROUPS_STYLES,
  })
}

function linkedMapPage() {
  return renderReact('src/routes/landing/Landing.tsx', {
    title: landingTitle,
    params: getMapLandingParams,
    css: LANDING_STYLES,
  })
}

function loginPage(params?: {failed: boolean}) {
  return renderReact('src/routes/login/Login.tsx', {
    params,
    css: ['src/routes/login/login.css'],
    title: 'Prisijungimas',
  })
}

const overlayData = {GET: handleGroupData}
const overlaySvg = {GET: handleGroupSvg}
const overlayPage = {GET: groupsPage(getCombosPageParams)}
const overlayEmbedded = {
  GET: renderReact('src/routes/group/GroupEmbedded.tsx', {
    title: mapsTitle,
    params: getGroupParams,
    css: [ZOOM_CSS, MAP_CSS, MAP_VIEWER_CSS, GROUP_CSS],
    isBare: true,
  }),
}
const similarityData = {GET: handleRegionsData}
const similarityPage = {GET: groupsPage(getSimilarityPageParams)}
const regionData = {GET: handleRegionData}
const regionSvg = {GET: handleRegionSvg}
const regionEmbedded = {
  GET: renderReact('src/routes/group/RegionEmbedded.tsx', {
    title: mapsTitle,
    params: getRegionParams,
    css: [ZOOM_CSS, MAP_CSS, MAP_VIEWER_CSS, GROUP_CSS],
    isBare: true,
  }),
}

const appRoutes: Routes = {
  '/': renderReact('src/routes/landing/Landing.tsx', {
    params: getLandingParams,
    css: LANDING_STYLES,
  }),
  '/group': {
    GET: renderReact('src/routes/group/Groups.tsx', {
      title: 'Persidengimai',
      params: getLandingParams,
      css: GROUPS_STYLES,
    }),
  },
  '/overlay/:maps/json': overlayData,
  '/overlay/:maps/svg': overlaySvg,
  '/overlay/:maps': overlayPage,
  '/overlay/:maps/embedded': overlayEmbedded,
  '/overlay/:maps/:region': overlayPage,
  '/similarity/:maps/json': similarityData,
  '/similarity/:maps': similarityPage,
  '/similarity/:maps/:region': similarityPage,
  '/similarity/:maps/:region/json': regionData,
  '/similarity/:maps/:region/svg': regionSvg,
  '/similarity/:maps/:region/embedded': regionEmbedded,
  '/group/:maps/all': overlayPage,
  '/group/:maps/all/json': overlayData,
  '/group/:maps/all/svg': overlaySvg,
  '/group/:maps/all/embedded': overlayEmbedded,
  '/group/:maps/json': similarityData,
  '/group/:maps/:region': similarityPage,
  '/group/:maps/:region/json': regionData,
  '/group/:maps/:region/svg': regionSvg,
  '/group/:maps/:region/embedded': regionEmbedded,
  '/map/list': {
    GET: renderReact('src/routes/map/MapList.tsx', {
      title: 'Žemėlapiai',
      guard: isLoggedIn,
      params: getMapListParams,
      css: [LIST_CSS],
    }),
  },
  '/map/new': {
    GET: renderReact('src/routes/map/MapNew.tsx', {
      title: 'Naujas žemėlapis',
      guard: isLoggedIn,
      params: getMapNewParams,
      css: [ZOOM_CSS, MAP_CSS],
    }),
    POST: handleMapPost,
  },
  '/map/:id/edit': {
    GET: renderReact('src/routes/map/MapEdit.tsx', {
      title: mapTitle,
      guard: isLoggedIn,
      params: getMapEditPageParams,
      css: [ZOOM_CSS, MAP_CSS],
    }),
  },
  '/map/:id/copy': {
    GET: renderReact('src/routes/map/MapNew.tsx', {
      title: 'Naujas žemėlapis',
      guard: isLoggedIn,
      params: getMapCopyParams,
      css: [ZOOM_CSS, MAP_CSS],
    }),
  },
  '/map/:id/embedded': {
    GET: renderReact('src/routes/map/MapEmbedded.tsx', {
      title: mapTitle,
      params: getMapViewParams,
      css: [ZOOM_CSS, MAP_CSS, MAP_VIEWER_CSS],
      isBare: true,
    }),
  },
  '/map/:id/json': {
    GET: handleMapData,
  },
  '/map/:id/svg': {
    GET: handleGeneratedSvg,
  },
  '/map/:id/default': {
    PUT: handleMapDefaultPut,
  },
  '/map/:id/:region': {
    GET: linkedMapPage(),
  },
  '/map/:id': {
    GET: linkedMapPage(),
    PUT: handleMapPut,
    DELETE: handleMapDelete,
  },
  '/base/list': {
    GET: renderReact('src/routes/base/BaseList.tsx', {
      title: 'Žemėlapių pagrindai',
      guard: hasRole('admin'),
      params: getBaseListParams,
      css: [LIST_CSS],
    }),
  },
  '/base/new': {
    GET: renderReact('src/routes/base/BaseNew.tsx', {
      title: 'Naujas žemėlapio pagrindas',
      guard: hasRole('admin'),
      css: [ZOOM_CSS, BASE_CSS],
    }),
    POST: handleBasePost,
  },
  '/base/:id/edit': {
    GET: renderReact('src/routes/base/BaseEdit.tsx', {
      title: baseTitle,
      guard: hasRole('admin'),
      params: getBaseParams,
      css: [ZOOM_CSS, BASE_CSS],
    }),
  },
  '/base/:id/default': {
    PUT: handleBaseDefaultPut,
  },
  '/base/:id': {
    GET: renderReact('src/routes/base/BasePreview.tsx', {
      title: baseTitle,
      guard: hasRole('admin'),
      params: getBaseParams,
      css: [ZOOM_CSS, BASE_CSS],
    }),
    PUT: handleBasePut,
    DELETE: handleBaseDelete,
  },
  '/admin': {
    GET: renderReact('src/routes/admin/AdminPanel.tsx', {
      title: 'Administravimas',
      guard: hasRole('admin'),
      params: getAdminParams,
      css: [LIST_CSS, 'src/routes/admin/admin.css'],
    }),
  },
  '/admin/users': {
    POST: createUser,
  },
  '/admin/users/:username': {
    DELETE: deleteUser,
  },
  '/user': {
    GET: renderReact('src/routes/user/UserPanel.tsx', {
      title: 'Vartotojo nustatymai',
      guard: isLoggedIn,
      params: getUserParams,
      css: ['src/routes/user/user.css'],
    }),
  },
  '/user/info': {
    PUT: handleInfoPut,
  },
  '/user/password': {
    PUT: handlePasswordPut,
  },
  '/login': {
    GET: loginPage(),
    POST: handleLoginPost(loginPage({failed: true})),
  },
  '/logout': {
    GET: handleLogout,
    POST: handleLogout,
  },
}

export const pageEntries = collectPages(appRoutes)

export const routes = defineRoutes({
  ...appRoutes,
  ...stylesheetRoutes(pageEntries),
  '/client/:file': {
    GET: clientBundle(pageEntries),
  },
})
