import {plainText} from 'src/routes/map/markup.tsx'

export const groupTitle = (maps: {name: string}[]) =>
  maps.map(({name}) => plainText(name)).join(' + ')
